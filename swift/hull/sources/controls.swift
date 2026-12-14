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

	/// What a control is, a button the person presses, a pane of glass behind others or words.
	enum Kind: String, Decodable {
		case button
		case panel
		case text
	}

	/// How heavy words are drawn, the system font's weights by name.
	enum Weight: String, Decodable {
		case regular
		case medium
		case semibold
		case bold

		var font: UIFont.Weight {
			switch self {
			case .regular: .regular
			case .medium: .medium
			case .semibold: .semibold
			case .bold: .bold
			}
		}
	}

	/// The system's two glasses, the regular one blurring what lies beneath and the clear one.
	enum Glass: String, Decodable {
		case regular
		case clear
	}

	/// A color for each appearance, as `#rrggbb` or `#rrggbbaa`, which the system picks between as it
	/// changes, a glass tinted through its alpha keeping the glass.
	struct Colors: Decodable, Equatable {
		let light: String
		let dark: String

		var color: UIColor {
			let light = Self.parsed(light)
			let dark = Self.parsed(dark)
			return UIColor { $0.userInterfaceStyle == .dark ? dark : light }
		}

		private static func parsed(_ hex: String) -> UIColor {
			let digits = hex.dropFirst()
			let value = UInt32(digits, radix: 16) ?? 0
			let rgb = digits.count == 8 ? value >> 8 : value
			let alpha = digits.count == 8 ? CGFloat(value & 0xFF) / 255 : 1
			return UIColor(
				red: CGFloat((rgb >> 16) & 0xFF) / 255, green: CGFloat((rgb >> 8) & 0xFF) / 255,
				blue: CGFloat(rgb & 0xFF) / 255, alpha: alpha)
		}
	}

	/// Where words stand along their line.
	enum Align: String, Decodable {
		case leading
		case center
		case trailing

		var text: NSTextAlignment {
			switch self {
			case .leading: .natural
			case .center: .center
			case .trailing: .right
			}
		}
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
		/// The width of the widest content among buttons stacked as one column, in points, by which
		/// each lays its content from the same edge, so their icons stand in one line.
		let column: Double?
		/// The glass's own color for each appearance, a tinted button's ground or a panel's tint.
		let tint: Colors?
		/// A panel's glass, the system's regular or its clear, which shows what lies beneath it more.
		let glass: Glass
		/// How far the icon's drawing reaches past its box on each side, in points, laid out by its box
		/// alone, as a mark's part standing out of it does.
		let bleed: Double
		let style: Style
		/// A panel's corner, in points.
		let radius: Double
		/// Words' size in points, their weight and where they stand along their line.
		let size: Double
		let weight: Weight
		let align: Align
		/// Words' color for each appearance, the page's own token, the text's where none is given.
		let color: Colors?
		/// The stretches of words drawn as links are, in `linkColor`, the system's link color where
		/// none is given.
		let links: [String]
		let linkColor: Colors?
		/// Shown as it is but taking no touch, as a control not yet wired to anything.
		let inert: Bool
		let appear: Appear

		enum CodingKeys: String, CodingKey {
			case id, kind, frame, title, label, icon, tinted, bleed, column, tint, glass, style, radius,
				size, weight,
				align,
				color
			case links, linkColor, inert, appear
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
			bleed = try container.decodeIfPresent(Double.self, forKey: .bleed) ?? 0
			column = try container.decodeIfPresent(Double.self, forKey: .column)
			tint = try container.decodeIfPresent(Colors.self, forKey: .tint)
			glass = try container.decodeIfPresent(Glass.self, forKey: .glass) ?? .regular
			style = try container.decodeIfPresent(Style.self, forKey: .style) ?? .glass
			radius = try container.decodeIfPresent(Double.self, forKey: .radius) ?? 0
			size = try container.decodeIfPresent(Double.self, forKey: .size) ?? 17
			weight = try container.decodeIfPresent(Weight.self, forKey: .weight) ?? .regular
			align = try container.decodeIfPresent(Align.self, forKey: .align) ?? .leading
			color = try container.decodeIfPresent(Colors.self, forKey: .color)
			links = try container.decodeIfPresent([String].self, forKey: .links) ?? []
			linkColor = try container.decodeIfPresent(Colors.self, forKey: .linkColor)
			inert = try container.decodeIfPresent(Bool.self, forKey: .inert) ?? false
			appear = try container.decodeIfPresent(Appear.self, forKey: .appear) ?? .instant
		}
	}

	/// The view the controls are placed in, the WebView's scroll view, so they scroll with the page.
	weak var host: UIView?
	/// A press told by the control's id, and by the link's words where it fell on a link of words.
	var send: (String, String?) -> Void = { _, _ in }
	private var shown: [String: (control: Control, view: UIView)] = [:]
	private var icons: [String: UIImage] = [:]

	/// The whole set as the page sends it, a view kept by its id rather than made again, stacked in
	/// the order the page gives them, those coming or going together moving as one.
	func apply(_ controls: [Control]) {
		let kept = Set(controls.map(\.id))
		var leaving: [(control: Control, view: UIView)] = []
		for (id, entry) in shown where !kept.contains(id) {
			shown[id] = nil
			leaving.append(entry)
		}
		leave(leaving)
		var entering: [(control: Control, view: UIView)] = []
		for control in controls {
			let existing = shown[control.id]
			let view = existing?.view ?? make(control)
			if existing?.control != control { draw(view, as: control) }
			if view.superview == nil {
				host?.addSubview(view)
				entering.append((control, view))
			}
			host?.bringSubviewToFront(view)
			shown[control.id] = (control, view)
		}
		enter(entering)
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
			return UIButton(primaryAction: UIAction { [weak self] _ in self?.send(id, nil) })
		case .panel:
			let panel = UIVisualEffectView(effect: UIGlassEffect())
			panel.clipsToBounds = true
			panel.layer.cornerCurve = .continuous
			return panel
		case .text:
			let id = control.id
			let words = Words()
			words.press = { [weak self] link in self?.send(id, link) }
			words.numberOfLines = 0
			words.adjustsFontForContentSizeCategory = false
			return words
		}
	}

	private func draw(_ view: UIView, as control: Control) {
		view.frame = control.frame.rect
		if let panel = view as? UIVisualEffectView {
			panel.layer.cornerRadius = control.radius
			let effect = UIGlassEffect(style: control.glass == .clear ? .clear : .regular)
			effect.tintColor = control.tint?.color
			panel.effect = effect
		}
		if let words = view as? Words {
			let text = control.title ?? ""
			// The alignment rides in the words, so a press finds them where the label draws them.
			let line = NSMutableParagraphStyle()
			line.alignment = control.align.text
			let drawn = NSMutableAttributedString(
				string: text,
				attributes: [
					.font: UIFont.systemFont(ofSize: control.size, weight: control.weight.font),
					.foregroundColor: control.color?.color ?? .label,
					.paragraphStyle: line,
				])
			for link in control.links {
				let found = (text as NSString).range(of: link)
				if found.location != NSNotFound {
					drawn.addAttribute(
						.foregroundColor, value: control.linkColor?.color ?? .link, range: found)
				}
			}
			words.show(drawn, links: control.links)
		}
		view.isUserInteractionEnabled = !control.inert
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
			look.image = control.icon.flatMap { image($0, tinted: control.tinted) }.map {
				let edge = CGFloat(control.bleed)
				return $0.withAlignmentRectInsets(
					UIEdgeInsets(top: edge, left: edge, bottom: edge, right: edge))
			}
			look.imagePadding = 8
			if let column = control.column {
				// From one edge for the whole column, the widest content still standing in the middle.
				let edge = max((control.frame.width - column) / 2, 0)
				look.contentInsets = NSDirectionalEdgeInsets(top: 0, leading: edge, bottom: 0, trailing: 0)
				button.contentHorizontalAlignment = .leading
			} else {
				button.contentHorizontalAlignment = .center
			}
			button.configuration = look
			button.tintColor = control.tint?.color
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

	/// How far a group rising together moves, from the screen's foot to its highest view's place,
	/// the same for every view in it, so the group rises as one piece.
	private func depth(of views: [UIView]) -> CGFloat {
		let top = views.map(\.frame.minY).min() ?? 0
		let tallest = views.map(\.frame.height).max() ?? 0
		guard let host else { return tallest }
		return max(host.bounds.maxY - top, tallest)
	}

	private func enter(_ entries: [(control: Control, view: UIView)]) {
		let rising = entries.filter { $0.control.appear == .rise }.map(\.view)
		guard !rising.isEmpty else { return }
		let moved = CGAffineTransform(translationX: 0, y: depth(of: rising))
		for view in rising { view.transform = moved }
		UIView.animate(springDuration: 0.5, bounce: 0.15) {
			for view in rising { view.transform = .identity }
		}
	}

	private func leave(_ entries: [(control: Control, view: UIView)]) {
		for entry in entries where entry.control.appear != .rise { entry.view.removeFromSuperview() }
		let sinking = entries.filter { $0.control.appear == .rise }.map(\.view)
		guard !sinking.isEmpty else { return }
		let moved = CGAffineTransform(translationX: 0, y: depth(of: sinking))
		UIView.animate(springDuration: 0.4, bounce: 0) {
			for view in sinking { view.transform = moved }
		} completion: { _ in
			for view in sinking { view.removeFromSuperview() }
		}
	}
}
