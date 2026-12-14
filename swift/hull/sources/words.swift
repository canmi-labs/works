import UIKit

/// Words whose links take a press, the one under the finger dimmed while it is held as a system
/// link is, the press told by the link's own words once the finger lifts on it.
final class Words: UILabel {
	/// The stretches drawn as links, by their words and where they stand in the text.
	private var links: [(name: String, range: NSRange)] = []
	/// The words as drawn at rest, which a held link is dimmed from.
	private var resting = NSAttributedString()
	/// The link the finger came down on, and whether it is on it still.
	private var held: Int?
	private var over = false
	var press: (String) -> Void = { _ in }

	/// How far past a link's words a touch still lands on it, so small words are easy to reach.
	private static let reach: CGFloat = 8

	func show(_ text: NSAttributedString, links names: [String]) {
		resting = text
		links = names.compactMap { name in
			let found = (text.string as NSString).range(of: name)
			return found.location == NSNotFound ? nil : (name, found)
		}
		held = nil
		attributedText = text
	}

	override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
		held = touches.first.flatMap { link(at: $0.location(in: self)) }
		guard held != nil else { return super.touchesBegan(touches, with: event) }
		over = true
		paint()
	}

	override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
		guard let held, let touch = touches.first else {
			return super.touchesMoved(touches, with: event)
		}
		let now = link(at: touch.location(in: self)) == held
		if now != over {
			over = now
			paint()
		}
	}

	override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
		guard let held else { return super.touchesEnded(touches, with: event) }
		if over { press(links[held].name) }
		letGo()
	}

	override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
		guard held != nil else { return super.touchesCancelled(touches, with: event) }
		letGo()
	}

	private func letGo() {
		held = nil
		over = false
		UIView.transition(with: self, duration: 0.25, options: .transitionCrossDissolve) {
			self.paint()
		}
	}

	/// The words at rest, or with the held link dimmed while the finger is on it.
	private func paint() {
		guard let held, over else {
			attributedText = resting
			return
		}
		let dimmed = NSMutableAttributedString(attributedString: resting)
		let range = links[held].range
		resting.enumerateAttribute(.foregroundColor, in: range) { value, part, _ in
			let color = (value as? UIColor) ?? .label
			dimmed.addAttribute(.foregroundColor, value: color.withAlphaComponent(0.3), range: part)
		}
		attributedText = dimmed
	}

	/// The link whose words stand under `point`, laid out as the label lays out its own.
	private func link(at point: CGPoint) -> Int? {
		let storage = NSTextStorage(attributedString: resting)
		let layout = NSLayoutManager()
		let container = NSTextContainer(
			size: CGSize(width: bounds.width, height: .greatestFiniteMagnitude))
		container.lineFragmentPadding = 0
		container.lineBreakMode = lineBreakMode
		layout.addTextContainer(container)
		storage.addLayoutManager(layout)
		// The label stands its words in the middle of its height.
		let top = (bounds.height - layout.usedRect(for: container).height) / 2
		return links.indices.first { index in
			let glyphs = layout.glyphRange(
				forCharacterRange: links[index].range, actualCharacterRange: nil)
			var hit = false
			layout.enumerateEnclosingRects(
				forGlyphRange: glyphs, withinSelectedGlyphRange: NSRange(location: NSNotFound, length: 0),
				in: container
			) { rect, stop in
				let reached = rect.offsetBy(dx: 0, dy: top).insetBy(dx: -Self.reach, dy: -Self.reach)
				if reached.contains(point) {
					hit = true
					stop.pointee = true
				}
			}
			return hit
		}
	}
}
