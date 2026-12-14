import UIKit

/// Native controls the page lays out, each standing over the place the page drew for it.
@MainActor
final class Controls {
	/// Where a control stands, in the page's own coordinates, which are the scroll view's content.
	struct Frame: Decodable, Equatable {
		let x: Double
		let y: Double
		let width: Double
		let height: Double
	}

	/// How a button looks, the system's tinted glass or its plain glass.
	enum Style: String, Decodable {
		case prominent
		case glass
	}

	struct Control: Decodable, Equatable {
		let id: String
		let title: String
		let style: Style
		let frame: Frame
	}

	/// The view the controls are placed in, the WebView's scroll view, so they scroll with the page.
	weak var host: UIView?
	var send: (String) -> Void = { _ in }
	private var shown: [String: (control: Control, button: UIButton)] = [:]

	/// The whole set as the page sends it, a button kept by its id rather than made again.
	func apply(_ controls: [Control]) {
		let kept = Set(controls.map(\.id))
		for (id, entry) in shown where !kept.contains(id) {
			entry.button.removeFromSuperview()
			shown[id] = nil
		}
		for control in controls {
			let button = shown[control.id]?.button ?? make(control.id)
			if shown[control.id]?.control != control { draw(button, as: control) }
			if button.superview == nil { host?.addSubview(button) }
			shown[control.id] = (control, button)
		}
	}

	/// Takes every control away, as a page the shell navigates from leaves its own behind.
	func clear() {
		apply([])
	}

	private func make(_ id: String) -> UIButton {
		UIButton(primaryAction: UIAction { [weak self] _ in self?.send(id) })
	}

	private func draw(_ button: UIButton, as control: Control) {
		var look: UIButton.Configuration =
			switch control.style {
			case .prominent: .prominentGlass()
			case .glass: .glass()
			}
		look.cornerStyle = .capsule
		var title = AttributedString(control.title)
		title.uiKit.font = .systemFont(ofSize: 17, weight: .semibold)
		look.attributedTitle = title
		button.configuration = look
		let frame = control.frame
		button.frame = CGRect(x: frame.x, y: frame.y, width: frame.width, height: frame.height)
	}
}
