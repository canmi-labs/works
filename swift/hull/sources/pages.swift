import Foundation
import UniformTypeIdentifiers
import WebKit

/// The paths of the pages' own origin whose calls go on to a server online, asked there natively as
/// a page on that server would ask them, its cookies kept by the app.
public struct Forwarding: Sendable {
	/// The server the calls go on to, its scheme, host and port.
	public let origin: URL
	/// The leading paths forwarded, each ending in a slash.
	public let paths: [String]

	public init(_ paths: [String], to origin: URL) {
		self.paths = paths
		self.origin = origin
	}

	/// The address on the server `url` is forwarded to, none where its path is the pages' own.
	func remote(for url: URL) -> URL? {
		let path = url.path(percentEncoded: true)
		guard paths.contains(where: { path.hasPrefix($0) }),
			var parts = URLComponents(url: origin, resolvingAgainstBaseURL: false)
		else { return nil }
		parts.percentEncodedPath = path
		parts.percentEncodedQuery = url.query(percentEncoded: true)
		return parts.url
	}

	/// The server's origin as a browser sends it, with no trailing slash.
	var header: String {
		let port = origin.port.map { ":\($0)" } ?? ""
		return "\(origin.scheme ?? "https")://\(origin.host() ?? "")\(port)"
	}
}

/// An app's own pages built into it, served at `app://pages/` from a directory of its bundle, every
/// address that names no file answered by its `index.html`, as a single-page app's host falls back.
final class Pages: NSObject, WKURLSchemeHandler {
	/// The scheme the pages are served under, and the host they stand at.
	nonisolated static let scheme = "app"
	nonisolated static let start = URL(string: "\(scheme)://pages/")!

	/// The session forwarded calls go through, keeping every cookie a server sets in the app's store.
	private static let session: URLSession = {
		let setup = URLSessionConfiguration.default
		setup.httpCookieStorage = .shared
		setup.httpCookieAcceptPolicy = .always
		setup.httpShouldSetCookies = true
		return URLSession(configuration: setup)
	}()

	private let directory: URL
	private let forwarding: Forwarding?
	/// The forwarded calls under way, each dropped when WebKit stops its task.
	private var running: [ObjectIdentifier: Task<Void, Never>] = [:]

	init(directory: URL, forwarding: Forwarding?) {
		self.directory = directory
		self.forwarding = forwarding
	}

	func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
		guard let url = task.request.url else {
			task.didFailWithError(URLError(.badURL))
			return
		}
		if let forwarding, let remote = forwarding.remote(for: url) {
			forward(task, to: remote, from: forwarding)
			return
		}
		let file = self.file(for: url.path())
		guard let data = try? Data(contentsOf: file) else {
			task.didFailWithError(URLError(.fileDoesNotExist))
			return
		}
		let type = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType
		let response = HTTPURLResponse(
			url: url, statusCode: 200, httpVersion: "HTTP/1.1",
			headerFields: [
				"Content-Type": type ?? "application/octet-stream",
				"Content-Length": String(data.count),
			])!
		task.didReceive(response)
		task.didReceive(data)
		task.didFinish()
	}

	func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {
		running.removeValue(forKey: ObjectIdentifier(task))?.cancel()
	}

	/// Asks `remote` what the page asked, as from the server's own origin, and hands its answer back
	/// as the page's, unless WebKit stopped the task meanwhile.
	private func forward(_ task: any WKURLSchemeTask, to remote: URL, from forwarding: Forwarding) {
		var request = task.request
		request.url = remote
		// Set once, as clearing a request's body stream clears its body as well.
		if task.request.httpBody == nil { request.httpBody = body(of: task.request) }
		request.setValue(forwarding.header, forHTTPHeaderField: "Origin")
		request.setValue(nil, forHTTPHeaderField: "Referer")
		// A forwarded call carries the app's own cookies, whatever WebKit's request said of them.
		request.setValue(nil, forHTTPHeaderField: "Cookie")
		request.httpShouldHandleCookies = true
		// The page's own document is the shell's scheme, whose domain no server's cookie matches.
		request.mainDocumentURL = remote
		let page = task.request.url ?? remote
		let id = ObjectIdentifier(task)
		running[id] = Task { [weak self] in
			let answer: (Data, URLResponse)?
			var failure: (any Error)?
			do { answer = try await Self.session.data(for: request) } catch {
				answer = nil
				failure = error
			}
			guard let self, self.running.removeValue(forKey: id) != nil else { return }
			if let (data, response) = answer {
				let remote = response as? HTTPURLResponse
				var fields = (remote?.allHeaderFields as? [String: String]) ?? [:]
				// The body arrives decoded, and the cookies stay with the app's own session.
				for name in ["Content-Encoding", "Content-Length", "Set-Cookie"] {
					fields = fields.filter { $0.key.caseInsensitiveCompare(name) != .orderedSame }
				}
				fields["Content-Length"] = String(data.count)
				let handed = HTTPURLResponse(
					url: page, statusCode: remote?.statusCode ?? 502, httpVersion: "HTTP/1.1",
					headerFields: fields)!
				task.didReceive(handed)
				task.didReceive(data)
				task.didFinish()
			} else {
				task.didFailWithError(failure ?? URLError(.unknown))
			}
		}
	}

	/// The body a page sent, which WebKit hands over whole or as a stream.
	private func body(of request: URLRequest) -> Data? {
		if let data = request.httpBody { return data }
		guard let stream = request.httpBodyStream else { return nil }
		stream.open()
		defer { stream.close() }
		var data = Data()
		var buffer = [UInt8](repeating: 0, count: 16 * 1024)
		// Read to its end, as a stream not yet ready says it has no bytes available.
		while true {
			let read = stream.read(&buffer, maxLength: buffer.count)
			if read <= 0 { break }
			data.append(buffer, count: read)
		}
		return data
	}

	/// The file `path` names inside the directory, or the pages' `index.html` where it names none.
	private func file(for path: String) -> URL {
		let relative = path.split(separator: "/").filter { $0 != ".." }.joined(separator: "/")
		let named = directory.appending(path: relative)
		var directoryFlag: ObjCBool = false
		let exists = FileManager.default.fileExists(atPath: named.path(), isDirectory: &directoryFlag)
		return exists && !directoryFlag.boolValue ? named : directory.appending(path: "index.html")
	}
}
