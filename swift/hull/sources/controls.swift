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

		var rect: CGRect { CGRect(x: x, y: y, width: width, height: height) }
	}

	/// What a control is, a button the person presses or a pane of glass behind others.
	enum Kind: String, Decodable {
		case button
		case panel
	}

	/// How a button's glass looks, the system's tinted, its plain or its clear.
	enum Style: String, Decodable {
		case prominent
		case glass
		case clear
	}

	/// How a control comes and goes, at once or rising from the screen's foot and sinking back.
	enum Appear: String, Decodable {
		case instant
		case rise
	}

	struct Control: Decodable, Equatable {
		let id: String
		let kind: Kind
		let frame: Frame
		let title: String?
		/// What a control with no title is called, read aloud in its place.
		let label: String?
		/// A PNG drawn by the page at three times its points, as a data URL, tinted as text is.
		let icon: String?
		/// Whether the icon takes the text's color, or keeps its own as a brand's mark does.
		let tinted: Bool
		let style: Style
		/// A panel's corner, in points.
		let radius: Double
		let appear: Appear

		enum CodingKeys: String, CodingKey {
			case id, kind, frame, title, label, icon, tinted, style, radius, appear
		}

		init(from decoder: any Decoder) throws {
			let container = try decoder.container(keyedBy: CodingKeys.self)
			id = try container.decode(String.self, forKey: .id)
			kind = try container.decodeIfPresent(Kind.self, forKey: .kind) ?? .button
			frame = try container.decode(Frame.self, forKey: .frame)
			title = try container.decodeIfPresent(String.self, forKey: .title)
			label = try container.decodeIfPresent(String.self, forKey: .label)
			icon = try container.decodeIfPresent(String.self, forKey: .icon)
			tinted = try container.decodeIfPresent(Bool.self, forKey: .tinted) ?? true
			style = try container.decodeIfPresent(Style.self, forKey: .style) ?? .glass
			radius = try container.decodeIfPresent(Double.self, forKey: .radius) ?? 0
			appear = try container.decodeIfPresent(Appear.self, forKey: .appear) ?? .instant
		}
	}

	/// The view the controls are placed in, the WebView's scroll view, so they scroll with the page.
	weak var host: UIView?
	var send: (String) -> Void = { _ in }
	private var shown: [String: (control: Control, view: UIView)] = [:]
	private var icons: [String: UIImage] = [:]

	/// The whole set as the page sends it, a view kept by its id rather than made again, stacked in
	/// the order the page gives them.
	func apply(_ controls: [Control]) {
		let kept = Set(controls.map(\.id))
		for (id, entry) in shown where !kept.contains(id) {
			shown[id] = nil
			leave(entry.view, as: entry.control)
		}
		for control in controls {
			let existing = shown[control.id]
			let view = existing?.view ?? make(control)
			if existing?.control != control { draw(view, as: control) }
			if view.superview == nil {
				host?.addSubview(view)
				enter(view, as: control)
			}
			host?.bringSubviewToFront(view)
			shown[control.id] = (control, view)
		}
	}

	/// Takes every control away at once, as a page the shell navigates from leaves its own behind.
	func clear() {
		for entry in shown.values { entry.view.removeFromSuperview() }
		shown = [:]
	}

	private func make(_ control: Control) -> UIView {
		switch control.kind {
		case .button:
			let id = control.id
			return UIButton(primaryAction: UIAction { [weak self] _ in self?.send(id) })
		case .panel:
			let panel = UIVisualEffectView(effect: UIGlassEffect())
			panel.clipsToBounds = true
			panel.layer.cornerCurve = .continuous
			return panel
		}
	}

	private func draw(_ view: UIView, as control: Control) {
		view.frame = control.frame.rect
		if let panel = view as? UIVisualEffectView {
			panel.layer.cornerRadius = control.radius
		}
		if let button = view as? UIButton {
			var look: UIButton.Configuration =
				switch control.style {
				case .prominent: .prominentGlass()
				case .glass: .glass()
				case .clear: .clearGlass()
				}
			look.cornerStyle = .capsule
			if let title = control.title {
				var text = AttributedString(title)
				text.uiKit.font = .systemFont(ofSize: 17, weight: .semibold)
				look.attributedTitle = text
			}
			look.image = control.icon.flatMap { image($0, tinted: control.tinted) }
			look.imagePadding = 8
			button.configuration = look
			button.accessibilityLabel = control.title ?? control.label
		}
	}

	/// The page's drawing of an icon, read once and kept by its data URL.
	private func image(_ url: String, tinted: Bool) -> UIImage? {
		if let known = icons[url] {
			return known.withRenderingMode(tinted ? .alwaysTemplate : .alwaysOriginal)
		}
		guard let comma = url.firstIndex(of: ","),
			let data = Data(base64Encoded: String(url[url.index(after: comma)...])),
			let drawn = UIImage(data: data, scale: 3)
		else { return nil }
		icons[url] = drawn
		return drawn.withRenderingMode(tinted ? .alwaysTemplate : .alwaysOriginal)
	}

	/// How far below its place a rising control starts, out past the screen's foot.
	private func depth(of view: UIView) -> CGFloat {
		guard let host else { return view.frame.height }
		let foot = host.bounds.maxY
		return max(foot - view.frame.minY, view.frame.height)
	}

	private func enter(_ view: UIView, as control: Control) {
		guard control.appear == .rise else { return }
		view.transform = CGAffineTransform(translationX: 0, y: depth(of: view))
		UIView.animate(springDuration: 0.5, bounce: 0.15) { view.transform = .identity }
	}

	private func leave(_ view: UIView, as control: Control) {
		guard control.appear == .rise else {
			view.removeFromSuperview()
			return
		}
		let depth = depth(of: view)
		UIView.animate(springDuration: 0.4, bounce: 0) {
			view.transform = CGAffineTransform(translationX: 0, y: depth)
		} completion: { _ in
			view.removeFromSuperview()
		}
	}
}
