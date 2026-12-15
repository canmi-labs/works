import UIKit

/// The page's action as a round button in glass, standing over the system's bar of tabs where one
/// stands, and gone while the page names none.
@MainActor
final class ActionButton: UIButton {
	private let chrome: Chrome
	/// The action drawn, compared with the chrome's so the button moves only as it changes.
	private var drawn: Chrome.Action?

	init(chrome: Chrome) {
		self.chrome = chrome
		super.init(frame: .zero)
		var look = UIButton.Configuration.glass()
		look.cornerStyle = .capsule
		configuration = look
		translatesAutoresizingMaskIntoConstraints = false
		NSLayoutConstraint.activate([
			widthAnchor.constraint(equalToConstant: 62),
			heightAnchor.constraint(equalTo: widthAnchor),
		])
		addAction(
			UIAction { [weak self] _ in
				guard let self, let action = self.drawn else { return }
				self.chrome.perform(action.id)
			}, for: .primaryActionTriggered)
		isHidden = true
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	/// The chrome's action as it stands, springing in where it came and out where it went.
	func update() {
		let action = chrome.action
		guard action != drawn else { return }
		let came = drawn == nil
		drawn = action
		guard let action else {
			UIView.animate(springDuration: 0.35, bounce: 0.3) {
				self.alpha = 0
				self.transform = CGAffineTransform(scaleX: 0.6, y: 0.6)
			} completion: { _ in
				if self.drawn == nil { self.isHidden = true }
			}
			return
		}
		configuration?.image = image(action)
		guard came else { return }
		isHidden = false
		alpha = 0
		transform = CGAffineTransform(scaleX: 0.6, y: 0.6)
		UIView.animate(springDuration: 0.35, bounce: 0.3) {
			self.alpha = 1
			self.transform = .identity
		}
	}

	/// The page's own drawing where it gave one, else the system's symbol.
	private func image(_ action: Chrome.Action) -> UIImage? {
		if let icon = action.icon, let drawing = chrome.drawing(icon) {
			let side: CGFloat = 24
			return UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { _ in
				drawing.draw(in: CGRect(x: 0, y: 0, width: side, height: side))
			}.withRenderingMode(.alwaysTemplate)
		}
		return action.symbol.flatMap {
			UIImage(
				systemName: $0,
				withConfiguration: UIImage.SymbolConfiguration(pointSize: 21, weight: .semibold))
		}
	}
}
