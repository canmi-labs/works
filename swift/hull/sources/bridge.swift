import AuthenticationServices
import UIKit
import WebKit

/// The channel between the page and the shell, messageHandlers.shell on the page.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
	static let name = "shell"

	struct Insets: Equatable {
		let top: Double
		let bottom: Double
		/// How much the rail of tabs covers at the trailing edge, the safe area where none stands.
		let right: Double
	}

	/// What the page sends, a JSON string tagged by its type.
	private enum Message: Decodable {
		case chrome(Chrome.State)
		case controls([Controls.Control])
		/// A stack of screens, for the tab it names or for a page under no tabs.
		case screens([Screens.Screen], tab: String?)
		/// A screen in the system's sheet over everything, none to put it away.
		case sheet(Screens.Screen?)
		/// A page over the app in Safari's sheet, or in the default browser where it is `away`.
		case open(URL, away: Bool)
		case authenticate(URL, scheme: String)
		case haptic(String)
		/// Puts words on the system's pasteboard, as a key the person pastes into another app.
		case copy(String)
		case alert(title: String, message: String?)
		/// Which of these addresses an app on this device would open, as the page offers only those.
		case openable([URL])
		/// The biometry this device has enrolled and its model, as a page offers its keys.
		case biometry
		/// This device's own identifier, kept across the app's reinstalls on this device alone.
		case deviceIdentifier
		/// A key of this device's own made, its public half read, signed with or let go, by its tag.
		case keyCreate(tag: String)
		case keyPublic(tag: String)
		case keySign(tag: String, data: Data, reason: String)
		case keyDelete(tag: String)
		case outdated
		/// The appearance the app stands in, `light`, `dark` or `system` to follow the device.
		case appearance(String)
		/// Whether the shell's own screens move less, moving between them without their motion.
		case motion(reduce: Bool)

		enum CodingKeys: String, CodingKey {
			case type, chrome, controls, screens, screen, tab, url, urls, scheme, style, title, message, tag
			case data, reason, text, away, reduce
		}

		init(from decoder: any Decoder) throws {
			let container = try decoder.container(keyedBy: CodingKeys.self)
			switch try container.decode(String.self, forKey: .type) {
			case "chrome": self = .chrome(try container.decode(Chrome.State.self, forKey: .chrome))
			case "controls":
				self = .controls(try container.decode([Controls.Control].self, forKey: .controls))
			case "screens":
				self = .screens(
					try container.decode([Screens.Screen].self, forKey: .screens),
					tab: try container.decodeIfPresent(String.self, forKey: .tab))
			case "sheet":
				self = .sheet(try container.decodeIfPresent(Screens.Screen.self, forKey: .screen))
			case "open":
				self = .open(
					try container.decode(URL.self, forKey: .url),
					away: try container.decodeIfPresent(Bool.self, forKey: .away) ?? false)
			case "authenticate":
				self = .authenticate(
					try container.decode(URL.self, forKey: .url),
					scheme: try container.decode(String.self, forKey: .scheme))
			case "haptic": self = .haptic(try container.decode(String.self, forKey: .style))
			case "copy": self = .copy(try container.decode(String.self, forKey: .text))
			case "alert":
				self = .alert(
					title: try container.decode(String.self, forKey: .title),
					message: try container.decodeIfPresent(String.self, forKey: .message))
			case "openable": self = .openable(try container.decode([URL].self, forKey: .urls))
			case "biometry": self = .biometry
			case "deviceIdentifier": self = .deviceIdentifier
			case "keyCreate": self = .keyCreate(tag: try container.decode(String.self, forKey: .tag))
			case "keyPublic": self = .keyPublic(tag: try container.decode(String.self, forKey: .tag))
			case "keySign":
				// The bytes signed come as base64, as a message carries text alone.
				guard let data = Data(base64Encoded: try container.decode(String.self, forKey: .data))
				else {
					throw DecodingError.dataCorruptedError(
						forKey: .data, in: container, debugDescription: "data is not base64")
				}
				self = .keySign(
					tag: try container.decode(String.self, forKey: .tag), data: data,
					reason: try container.decode(String.self, forKey: .reason))
			case "keyDelete": self = .keyDelete(tag: try container.decode(String.self, forKey: .tag))
			case "outdated": self = .outdated
			case "appearance": self = .appearance(try container.decode(String.self, forKey: .style))
			case "motion": self = .motion(reduce: try container.decode(Bool.self, forKey: .reduce))
			case let other:
				throw DecodingError.dataCorruptedError(
					forKey: .type, in: container, debugDescription: "unknown message type \(other)")
			}
		}
	}

	private let chrome: Chrome
	private let controls: Controls
	private let screens: Screens
	private let configuration: Configuration
	weak var webView: WKWebView?
	/// Shows a page the page asked for over it, the shell's own sheet.
	var open: (URL, Bool) -> Void = { _, _ in }
	/// Signs in through the system's sheet at a URL, answering with the address it came back to.
	var authenticate: (URL, String) async throws -> URL = { _, _ in throw CancellationError() }
	/// Tells the person something in the system's own alert, answering once they dismiss it.
	var alert: (String, String?) async -> Void = { _, _ in }
	/// Stands the app in the appearance the page chose.
	var appearance: (String) -> Void = { _ in }

	init(chrome: Chrome, controls: Controls, screens: Screens, configuration: Configuration) {
		self.chrome = chrome
		self.controls = controls
		self.screens = screens
		self.configuration = configuration
	}

	func userContentController(
		_ userContentController: WKUserContentController,
		didReceive message: WKScriptMessage
	) async -> (Any?, String?) {
		// Only the app's own pages drive the shell, never a page a redirect wandered to.
		guard message.frameInfo.isMainFrame,
			configuration.keeps(host: message.frameInfo.securityOrigin.host)
		else {
			return (nil, "the page is not one the shell keeps")
		}
		guard let body = message.body as? String, let data = body.data(using: .utf8) else {
			return (nil, "a message is a JSON string")
		}
		do {
			switch try JSONDecoder().decode(Message.self, from: data) {
			case .chrome(let state):
				chrome.apply(state)
			case .controls(let set):
				controls.apply(set)
			case .screens(let stack, let tab):
				screens.apply(stack, tab: tab)
			case .sheet(let screen):
				screens.present(screen)
			case .open(let url, let away):
				open(url, away)
			case .authenticate(let url, let scheme):
				// The answer is the address the sign-in came back to, the page reading what it carries.
				do {
					return (try await authenticate(url, scheme).absoluteString, nil)
				} catch {
					// A person closing the sheet is a cancel, anything else said as it was.
					let closed = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
					return (nil, closed || error is CancellationError ? "canceled" : "\(error)")
				}
			case .haptic(let style):
				haptic(style)
			case .copy(let text):
				UIPasteboard.general.string = text
			case .alert(let title, let message):
				await alert(title, message)
			case .openable(let urls):
				// Only a scheme the app declares among LSApplicationQueriesSchemes is answered true.
				return (urls.filter { UIApplication.shared.canOpenURL($0) }.map(\.absoluteString), nil)
			case .biometry:
				return (DeviceKeys.biometry(), nil)
			case .deviceIdentifier:
				return (DeviceKeys.identifier(), nil)
			case .keyCreate(let tag):
				do {
					return (try DeviceKeys.create(tag: tag).base64EncodedString(), nil)
				} catch {
					return (nil, error.said)
				}
			case .keyPublic(let tag):
				return (DeviceKeys.publicKey(tag: tag)?.base64EncodedString(), nil)
			case .keySign(let tag, let data, let reason):
				do {
					return (try await DeviceKeys.sign(tag: tag, data: data, reason: reason).base64EncodedString(), nil)
				} catch {
					return (nil, error.said)
				}
			case .keyDelete(let tag):
				DeviceKeys.delete(tag: tag)
			case .outdated:
				chrome.outdate()
			case .appearance(let style):
				appearance(style)
			case .motion(let reduce):
				screens.reduceMotion = reduce
			}
			return (nil, nil)
		} catch {
			return (nil, String(describing: error))
		}
	}

	func emit(_ event: Chrome.Event) {
		switch event {
		case .tab(let id): send(["type": "tab", "id": id])
		case .action(let id): send(["type": "action", "id": id])
		}
	}

	/// A control the person pressed, by the id the page gave it, and the link's words where the
	/// press fell on a link of its words.
	func press(_ id: String, link: String?) {
		var event: [String: Any] = ["type": "press", "id": id]
		if let link { event["link"] = link }
		send(event)
	}

	/// What the person did on a screen the page described, by its id and the row's.
	func emit(_ event: Screens.Event) {
		switch event {
		case .select(let screen, let row): send(["type": "select", "screen": screen] + Self.place(row))
		case .toggle(let screen, let row, let on):
			send(["type": "toggle", "screen": screen, "on": on] + Self.place(row))
		case .back(let tab, let depth):
			var event: [String: Any] = ["type": "back", "depth": depth]
			if let tab { event["tab"] = tab }
			send(event)
		case .edit(let screen, let row, let text):
			send(["type": "edit", "screen": screen, "text": text] + Self.place(row))
		case .button(let screen): send(["type": "button", "screen": screen])
		case .picture(let screen, let row):
			send(["type": "picture", "screen": screen] + Self.place(row))
		case .search(let screen, let text):
			send(["type": "search", "screen": screen, "text": text])
		case .dismiss(let screen): send(["type": "dismiss", "screen": screen])
		case .refresh(let screen): send(["type": "refresh", "screen": screen])
		}
	}

	/// A row's place as an event names it, its section's id and its own.
	private static func place(_ place: Screens.Place) -> [String: Any] {
		["section": place.section, "row": place.row]
	}

	func emit(_ insets: Insets) {
		send(["type": "insets", "top": insets.top, "bottom": insets.bottom, "right": insets.right])
	}

	private func send(_ event: [String: Any]) {
		webView?.callAsyncJavaScript(
			"window.shell?.receive(event)", arguments: ["event": event], in: nil, in: .page,
			completionHandler: nil)
	}

	private func haptic(_ style: String) {
		switch style {
		case "selection": UISelectionFeedbackGenerator().selectionChanged()
		case "light": UIImpactFeedbackGenerator(style: .light).impactOccurred()
		case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
		default: UIImpactFeedbackGenerator(style: .medium).impactOccurred()
		}
	}
}

extension Dictionary {
	/// The pairs of both, the right's where they share a key.
	fileprivate static func + (left: Self, right: Self) -> Self {
		left.merging(right) { $1 }
	}
}
