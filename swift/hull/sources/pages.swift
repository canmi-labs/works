import Foundation
import UniformTypeIdentifiers
import WebKit

/// An app's own pages built into it, served at `hull://app/` from a directory of its bundle, every
/// address that names no file answered by its `index.html`, as a single-page app's host falls back.
final class Pages: NSObject, WKURLSchemeHandler {
	/// The scheme the pages are served under, and the host they stand at.
	nonisolated static let scheme = "hull"
	nonisolated static let start = URL(string: "\(scheme)://app/")!

	private let directory: URL

	init(directory: URL) {
		self.directory = directory
	}

	func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
		guard let url = task.request.url else {
			task.didFailWithError(URLError(.badURL))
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

	func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

	/// The file `path` names inside the directory, or the pages' `index.html` where it names none.
	private func file(for path: String) -> URL {
		let relative = path.split(separator: "/").filter { $0 != ".." }.joined(separator: "/")
		let named = directory.appending(path: relative)
		var directoryFlag: ObjCBool = false
		let exists = FileManager.default.fileExists(atPath: named.path(), isDirectory: &directoryFlag)
		return exists && !directoryFlag.boolValue ? named : directory.appending(path: "index.html")
	}
}
