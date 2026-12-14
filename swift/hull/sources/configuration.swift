import Foundation

/// What an app tells the shell, the page it opens and the hosts it keeps inside.
public struct Configuration: Sendable {
	/// The page the shell opens, which HULL_URL replaces during development.
	public let start: URL
	/// The hosts a tapped link stays in the shell for, each with its subdomains.
	public let hosts: Set<String>
	/// Appended to the user agent, so a server can tell the shell from a browser.
	public let agent: String
	/// A directory of the app's own pages built into it, served at `hull://app/`, none for the web.
	public let pages: URL?

	public init(start: URL, hosts: Set<String> = [], agent: String) {
		self.init(start: start, hosts: hosts, agent: agent, pages: nil)
	}

	/// Opens the app's own pages built into it, the directory `pages` of its bundle.
	public init(pages: URL, hosts: Set<String> = [], agent: String) {
		self.init(start: Pages.start, hosts: hosts, agent: agent, pages: pages)
	}

	private init(start: URL, hosts: Set<String>, agent: String, pages: URL?) {
		self.start = start
		self.hosts = hosts.union([start.host()].compactMap { $0 })
		self.agent = agent
		self.pages = pages
	}

	/// The same configuration opening `start`, its host kept as well, its built pages left aside.
	func starting(at start: URL) -> Configuration {
		Configuration(start: start, hosts: hosts, agent: agent, pages: nil)
	}

	func keeps(_ url: URL) -> Bool {
		guard let host = url.host() else { return true }
		return keeps(host: host)
	}

	func keeps(host: String) -> Bool {
		hosts.contains { host == $0 || host.hasSuffix(".\($0)") }
	}
}
