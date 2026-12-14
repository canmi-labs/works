import Observation

/// The native chrome the page asks for, drawn in glass over the WebView by ChromeView.
@MainActor
@Observable
final class Chrome {
	struct Tab: Decodable, Identifiable, Equatable {
		let id: String
		let title: String
		let symbol: String
	}

	struct Action: Decodable, Equatable {
		let id: String
		let symbol: String
	}

	/// The whole chrome as the page sends it, replacing what was there.
	struct State: Decodable {
		let tabs: [Tab]
		let selected: String?
		let action: Action?
	}

	enum Event {
		case tab(String)
		case action(String)
	}

	private(set) var tabs: [Tab] = []
	private(set) var selected: String?
	private(set) var action: Action?
	/// Whether the page met a server whose contract it was built before, for as long as it runs.
	private(set) var outdated = false

	@ObservationIgnored var send: (Event) -> Void = { _ in }

	func apply(_ state: State) {
		tabs = state.tabs
		selected = state.selected
		action = state.action
	}

	func select(_ id: String) {
		guard id != selected else { return }
		selected = id
		send(.tab(id))
	}

	func outdate() {
		outdated = true
	}

	func perform(_ id: String) {
		send(.action(id))
	}
}
