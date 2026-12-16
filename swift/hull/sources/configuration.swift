import Foundation

/// What an app tells the shell, the page it opens and the hosts it keeps inside.
public struct Configuration: Sendable {
	/// The page the shell opens, which SHELL_URL replaces during development.
	public let start: URL
	/// The hosts a tapped link stays in the shell for, each with its subdomains.
	public let hosts: Set<String>
	/// Appended to the user agent, so a server can tell the shell from a browser.
	public let agent: String
	/// A directory of the app's own pages built into it, served at `app://pages/`, none for the web.
	public let pages: URL?
	/// The paths of the built pages' origin asked of a server online, none for the web.
	public let forwarding: Forwarding?

	public init(start: URL, hosts: Set<String> = [], agent: String) {
		self.init(start: start, hosts: hosts, agent: agent, pages: nil, forwarding: nil)
	}

	/// Opens the app's own pages built into it, the directory `pages` of its bundle, the calls
	/// `forwarding` names asked of its server.
	public init(
		pages: URL, forwarding: Forwarding? = nil, hosts: Set<String> = [], agent: String
	) {
		self.init(
			start: Pages.start, hosts: hosts, agent: agent, pages: pages, forwarding: forwarding)
	}

	private init(
		start: URL, hosts: Set<String>, agent: String, pages: URL?, forwarding: Forwarding?
	) {
		self.start = start
		self.hosts = hosts.union([start.host()].compactMap { $0 })
		self.agent = agent
		self.pages = pages
		self.forwarding = forwarding
	}

	/// The same configuration opening `start`, its host kept as well, its built pages left aside.
	func starting(at start: URL) -> Configuration {
		Configuration(start: start, hosts: hosts, agent: agent, pages: nil, forwarding: nil)
	}

	func keeps(_ url: URL) -> Bool {
		guard let host = url.host() else { return true }
		return keeps(host: host)
	}

	func keeps(host: String) -> Bool {
		hosts.contains { host == $0 || host.hasSuffix(".\($0)") }
	}
}
