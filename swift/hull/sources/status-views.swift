import UIKit

/// The glass pill at the top, saying the device is offline or the app is older than the server.
@MainActor
final class StatusPill: UIVisualEffectView {
	private let symbol = UIImageView()
	private let words = UILabel()
	/// What it says, none while it is gone.
	private var said: String?

	init() {
		super.init(effect: UIGlassEffect())
		cornerConfiguration = .capsule()
		translatesAutoresizingMaskIntoConstraints = false
		symbol.preferredSymbolConfiguration = UIImage.SymbolConfiguration(
			pointSize: 14, weight: .semibold)
		symbol.tintColor = .label
		words.font = .systemFont(ofSize: 14, weight: .semibold)
		let row = UIStackView(arrangedSubviews: [symbol, words])
		row.spacing = 6
		row.alignment = .center
		row.translatesAutoresizingMaskIntoConstraints = false
		contentView.addSubview(row)
		NSLayoutConstraint.activate([
			row.topAnchor.constraint(equalTo: contentView.topAnchor, constant: 10),
			row.bottomAnchor.constraint(equalTo: contentView.bottomAnchor, constant: -10),
			row.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 16),
			row.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -16),
		])
		isHidden = true
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	/// The pill as the connection and the chrome stand, moving in from the top and out to it.
	func update(online: Bool, outdated: Bool) {
		let said: (String, String)? =
			!online
			? ("Offline", "wifi.slash")
			: outdated ? ("Update this app to keep going", "arrow.down.app") : nil
		guard said?.0 != self.said else { return }
		self.said = said?.0
		let away = CGAffineTransform(translationX: 0, y: -60)
		guard let (title, name) = said else {
			UIView.animate(springDuration: 0.4, bounce: 0.25) {
				self.alpha = 0
				self.transform = away
			} completion: { _ in
				if self.said == nil { self.isHidden = true }
			}
			return
		}
		words.text = title
		symbol.image = UIImage(systemName: name)
		if isHidden {
			isHidden = false
			alpha = 0
			transform = away
		}
		UIView.animate(springDuration: 0.4, bounce: 0.25) {
			self.alpha = 1
			self.transform = .identity
		}
	}
}

/// What stands in for the page when it could not be loaded at all.
@MainActor
final class FallbackView: UIView {
	init(host: String, detail: String?, retry: @escaping () -> Void) {
		super.init(frame: .zero)
		backgroundColor = .systemBackground

		let mark = UIImageView(
			image: UIImage(
				systemName: "wifi.exclamationmark",
				withConfiguration: UIImage.SymbolConfiguration(pointSize: 44, weight: .medium)))
		mark.tintColor = .secondaryLabel
		let title = Self.label(
			"Can't reach \(host)", .systemFont(ofSize: 20, weight: .semibold), .label)
		let lead = Self.label(
			"The page opens as soon as the network returns.", .systemFont(ofSize: 15), .secondaryLabel)
		var parts: [UIView] = [mark, title, lead]
		if let detail {
			parts.append(
				Self.label(detail, .monospacedSystemFont(ofSize: 12, weight: .regular), .tertiaryLabel))
		}
		var look = UIButton.Configuration.glass()
		look.title = "Try again"
		let again = UIButton(configuration: look, primaryAction: UIAction { _ in retry() })
		parts.append(again)

		let column = UIStackView(arrangedSubviews: parts)
		column.axis = .vertical
		column.alignment = .center
		column.spacing = 16
		column.setCustomSpacing(24, after: parts[parts.count - 2])
		column.translatesAutoresizingMaskIntoConstraints = false
		addSubview(column)
		NSLayoutConstraint.activate([
			column.centerYAnchor.constraint(equalTo: centerYAnchor),
			column.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 32),
			column.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -32),
		])
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private static func label(_ text: String, _ font: UIFont, _ color: UIColor) -> UILabel {
		let label = UILabel()
		label.text = text
		label.font = font
		label.textColor = color
		label.numberOfLines = 0
		label.textAlignment = .center
		return label
	}
}
