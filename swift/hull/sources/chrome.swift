import Observation
import UIKit

/// The native chrome the page asks for over the WebView, its tabs the system's own bar and its
/// action drawn in glass by ChromeView.
@MainActor
@Observable
final class Chrome {
	/// A tab, its icon the page's own drawing, a PNG data URL at three times its points tinted as
	/// text, or a symbol of the system's where it gives none.
	struct Tab: Decodable, Identifiable, Equatable {
		let id: String
		let title: String
		let icon: String?
		let symbol: String?
	}

	struct Action: Decodable, Equatable {
		let id: String
		let icon: String?
		let symbol: String?
	}

	/// Each drawing a tab or the action was given, read once by its data URL.
	@ObservationIgnored private var drawings: [String: UIImage] = [:]

	/// The page's drawing `url` names, as an image the chrome tints.
	func drawing(_ url: String) -> UIImage? {
		if let known = drawings[url] { return known }
		guard let comma = url.firstIndex(of: ","),
			let data = Data(base64Encoded: String(url[url.index(after: comma)...])),
			let image = UIImage(data: data, scale: 3)?.withRenderingMode(.alwaysTemplate)
		else { return nil }
		drawings[url] = image
		return image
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
	/// Told whenever the page sends the chrome, as the system's own bar of tabs is drawn apart.
	@ObservationIgnored var changed: () -> Void = {}

	func apply(_ state: State) {
		tabs = state.tabs
		selected = state.selected
		action = state.action
		changed()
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
