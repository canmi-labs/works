import Network
import Observation

/// Whether the device has a usable network path, as the system reports it.
@MainActor
@Observable
final class Connection {
	private(set) var online = true

	@ObservationIgnored var changed: (Bool) -> Void = { _ in }
	@ObservationIgnored private let monitor = NWPathMonitor()

	init() {
		monitor.pathUpdateHandler = { [weak self] path in
			let online = path.status == .satisfied
			Task { @MainActor in self?.update(online) }
		}
		monitor.start(queue: DispatchQueue(label: "hull.connection"))
	}

	private func update(_ online: Bool) {
		guard online != self.online else { return }
		self.online = online
		changed(online)
	}
}
