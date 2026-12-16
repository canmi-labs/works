import Foundation
import Network

/// Whether the device has a usable network path, as the system reports it.
@MainActor
final class Connection {
	private(set) var online = true

	var changed: (Bool) -> Void = { _ in }
	private let monitor = NWPathMonitor()

	init() {
		monitor.pathUpdateHandler = { [weak self] path in
			let online = path.status == .satisfied
			Task { @MainActor in self?.update(online) }
		}
		monitor.start(queue: DispatchQueue(label: "shell.connection"))
	}

	private func update(_ online: Bool) {
		guard online != self.online else { return }
		self.online = online
		changed(online)
	}
}
