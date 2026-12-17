import DeviceKit
import LocalAuthentication
import Security
import UIKit

/// Keys made on this device, each used only behind the person's own face or finger, so a page can
/// prove to its server that the person holding the device is the one who set it up. On a device
/// the private half stays in the Secure Enclave; the simulator, which has none, keeps it in the
/// keychain behind the same biometry, so its flows can be tried.
@MainActor
enum DeviceKeys {
	enum Failure: Error {
		/// The person put the system's asking away.
		case canceled
		/// The key no longer answers, as the enrolled faces or fingers changed since it was made.
		case invalidated
		case missing
		case failed(String)

		/// The words the page is answered with.
		var said: String {
			switch self {
			case .canceled: "canceled"
			case .invalidated: "invalidated"
			case .missing: "missing"
			case .failed(let words): words
			}
		}
	}

	/// Which biometry the device has enrolled, `faceID`, `touchID` or `none`, and its model's name.
	static func biometry() -> [String: String] {
		let context = LAContext()
		var error: NSError?
		let enrolled = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
		let kind: String =
			switch enrolled ? context.biometryType : .none {
			case .faceID: "faceID"
			case .touchID: "touchID"
			default: "none"
			}
		return ["biometry": kind, "model": model()]
	}

	/// The device's model as people know it, as iPhone 17 Pro, its hardware identifier named by
	/// DeviceKit, or the system's plain iPhone where DeviceKit knows no such identifier.
	static func model() -> String {
		#if targetEnvironment(simulator)
			let identifier = ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"] ?? ""
		#else
			var system = utsname()
			uname(&system)
			let identifier = withUnsafeBytes(of: system.machine) { bytes in
				String(decoding: bytes.prefix { $0 != 0 }, as: UTF8.self)
			}
		#endif
		let device = Device.mapToDevice(identifier: identifier)
		if case .unknown = device { return UIDevice.current.model }
		return device.description
	}

	/// This device's own identifier, made once and kept in the keychain on this device alone, so it
	/// stands across the app's reinstalls and never moves to another device by a backup. It names the
	/// device, never proves it, as anything on it can read it.
	static func identifier() -> String {
		let query: [String: Any] = [
			kSecClass as String: kSecClassGenericPassword,
			kSecAttrService as String: "device-identifier",
			kSecAttrAccount as String: "device",
		]
		var found: CFTypeRef?
		var asked = query
		asked[kSecReturnData as String] = true
		if SecItemCopyMatching(asked as CFDictionary, &found) == errSecSuccess,
			let data = found as? Data, let kept = String(data: data, encoding: .utf8)
		{
			return kept
		}
		let made = UUID().uuidString.lowercased()
		var added = query
		added[kSecValueData as String] = Data(made.utf8)
		added[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
		SecItemAdd(added as CFDictionary, nil)
		return made
	}

	/// Makes the key `tag` names, any one it named before let go, answering its public half as
	/// X9.63 bytes.
	static func create(tag: String) throws(Failure) -> Data {
		delete(tag: tag)
		var error: Unmanaged<CFError>?
		// Used only behind the faces or fingers enrolled now, never the passcode, RFC 9q4pl of the
		// console, and only while the device has a passcode at all.
		var flags: SecAccessControlCreateFlags = [.biometryCurrentSet]
		#if !targetEnvironment(simulator)
			flags.insert(.privateKeyUsage)
		#endif
		guard
			let access = SecAccessControlCreateWithFlags(
				nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, flags, &error)
		else { throw .failed(described(error)) }
		var attributes: [String: Any] = [
			kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom,
			kSecAttrKeySizeInBits as String: 256,
			kSecPrivateKeyAttrs as String: [
				kSecAttrIsPermanent as String: true,
				kSecAttrApplicationTag as String: Data(tag.utf8),
				kSecAttrAccessControl as String: access,
			],
		]
		#if !targetEnvironment(simulator)
			attributes[kSecAttrTokenID as String] = kSecAttrTokenIDSecureEnclave
		#endif
		guard let key = SecKeyCreateRandomKey(attributes as CFDictionary, &error) else {
			throw .failed(described(error))
		}
		return try publicHalf(of: key)
	}

	/// The public half of the key `tag` names as X9.63 bytes, none where this device holds none.
	static func publicKey(tag: String) -> Data? {
		guard let key = privateKey(tag: tag, context: nil) else { return nil }
		return try? publicHalf(of: key)
	}

	/// Signs `data` with the key `tag` names, as ECDSA over SHA-256 in DER, once the person's face
	/// or finger answers the system's asking, which says `reason`.
	static func sign(tag: String, data: Data, reason: String) async throws(Failure) -> Data {
		guard privateKey(tag: tag, context: nil) != nil else { throw .missing }
		let context = LAContext()
		// The face alone, its passcode never offered in its stead.
		context.localizedFallbackTitle = ""
		do {
			try await context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason)
		} catch let error as LAError where [.userCancel, .appCancel, .systemCancel].contains(error.code) {
			throw .canceled
		} catch {
			throw .failed(error.localizedDescription)
		}
		// The key read through the context just answered, so the face is not asked twice.
		guard let key = privateKey(tag: tag, context: context) else { throw .invalidated }
		var error: Unmanaged<CFError>?
		guard
			let signed = SecKeyCreateSignature(
				key, .ecdsaSignatureMessageX962SHA256, data as CFData, &error)
		else { throw .invalidated }
		return signed as Data
	}

	/// Lets the key `tag` names go, where this device holds one.
	static func delete(tag: String) {
		SecItemDelete(
			[
				kSecClass as String: kSecClassKey,
				kSecAttrApplicationTag as String: Data(tag.utf8),
			] as CFDictionary)
	}

	private static func privateKey(tag: String, context: LAContext?) -> SecKey? {
		var query: [String: Any] = [
			kSecClass as String: kSecClassKey,
			kSecAttrApplicationTag as String: Data(tag.utf8),
			kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom,
			kSecReturnRef as String: true,
		]
		if let context { query[kSecUseAuthenticationContext as String] = context }
		var found: CFTypeRef?
		guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let found else {
			return nil
		}
		return (found as! SecKey)
	}

	private static func publicHalf(of key: SecKey) throws(Failure) -> Data {
		var error: Unmanaged<CFError>?
		guard let half = SecKeyCopyPublicKey(key),
			let bytes = SecKeyCopyExternalRepresentation(half, &error)
		else { throw .failed(described(error)) }
		return bytes as Data
	}

	private static func described(_ error: Unmanaged<CFError>?) -> String {
		error.map { String(describing: $0.takeRetainedValue()) } ?? "the key could not be made"
	}
}
