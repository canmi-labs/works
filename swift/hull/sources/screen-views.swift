import UIKit

// The rows the shell lays out itself, beside the system's own configurations in ./screens.swift.

/// How far a view of the shell's own stands in from its row's edges, as the system's own rows do,
/// fixed rather than the margins a cell hands down, which differ between devices.
enum Inset {
	static let side: CGFloat = 20
}

/// A screen's own head, its icon large over its title and a line under it, centered on the
/// screen's ground as the system's own details of a device stand.
struct Hero: UIContentConfiguration {
	var image: UIImage?
	var side: CGFloat
	var title: String
	var subtitle: String?
	var action: String?
	var pressed: () -> Void

	func makeContentView() -> any UIView & UIContentView { HeroView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Hero { self }
}

final class HeroView: UIView, UIContentView {
	private let picture = Picture()
	private let title = UILabel()
	private let subtitle = UILabel()
	private lazy var width = picture.widthAnchor.constraint(equalToConstant: 64)

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Hero) {
		self.configuration = configuration
		super.init(frame: .zero)
		title.font = .preferredFont(forTextStyle: .title2).bold
		subtitle.font = .preferredFont(forTextStyle: .subheadline)
		subtitle.textColor = .secondaryLabel
		for label in [title, subtitle] {
			label.textAlignment = .center
			label.numberOfLines = 0
			label.adjustsFontForContentSizeCategory = true
		}
		let column = UIStackView(arrangedSubviews: [picture, title, subtitle])
		column.axis = .vertical
		column.alignment = .center
		column.spacing = 4
		column.setCustomSpacing(12, after: picture)
		column.translatesAutoresizingMaskIntoConstraints = false
		addSubview(column)
		NSLayoutConstraint.activate([
			width,
			picture.heightAnchor.constraint(equalTo: picture.widthAnchor),
			column.topAnchor.constraint(equalTo: topAnchor, constant: 12),
			column.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -12),
			column.leadingAnchor.constraint(equalTo: leadingAnchor, constant: Inset.side),
			column.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -Inset.side),
		])
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let hero = configuration as? Hero else { return }
		picture.show(hero.image, action: hero.action, pressed: hero.pressed)
		width.constant = hero.side
		picture.isHidden = hero.image == nil
		title.text = hero.title
		subtitle.text = hero.subtitle
		subtitle.isHidden = hero.subtitle == nil
	}
}

/// A field of words in a row, the page's words until the person types, then theirs while they do,
/// told as they change.
struct Field: UIContentConfiguration {
	var text: String
	var placeholder: String
	/// `plain` for a handle typed as is, `code` for a one-time code's digits, else a name.
	var typing: String?
	var edited: (String) -> Void
	var returned: () -> Void

	func makeContentView() -> any UIView & UIContentView { FieldView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Field { self }
}

final class FieldView: UIView, UIContentView, UITextFieldDelegate {
	private let field = UITextField()

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Field) {
		self.configuration = configuration
		super.init(frame: .zero)
		field.font = .preferredFont(forTextStyle: .body)
		field.adjustsFontForContentSizeCategory = true
		field.clearButtonMode = .whileEditing
		field.returnKeyType = .done
		field.delegate = self
		field.translatesAutoresizingMaskIntoConstraints = false
		addSubview(field)
		NSLayoutConstraint.activate([
			field.topAnchor.constraint(equalTo: topAnchor, constant: 10),
			field.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -10),
			field.leadingAnchor.constraint(equalTo: leadingAnchor, constant: Inset.side),
			field.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -Inset.side),
			field.heightAnchor.constraint(greaterThanOrEqualToConstant: 32),
		])
		field.addAction(
			UIAction { [weak self] _ in
				guard let self, let typed = self.configuration as? Field else { return }
				typed.edited(self.field.text ?? "")
			}, for: .editingChanged)
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let typed = configuration as? Field else { return }
		// The person's words while they type, as the page's echo of them comes a step behind, but for
		// a code the page empties, as a refused one is taken back.
		let emptied = typed.typing == "code" && typed.text.isEmpty
		if !field.isFirstResponder || emptied, field.text != typed.text { field.text = typed.text }
		field.placeholder = typed.placeholder
		let written = typed.typing == nil
		field.autocapitalizationType = written ? .words : .none
		field.autocorrectionType = written ? .default : .no
		field.spellCheckingType = written ? .default : .no
		// A code's digits on the number pad, which offers the code a message or a password holds.
		field.keyboardType = typed.typing == "code" ? .numberPad : .default
		field.textContentType =
			switch typed.typing {
			case "code": .oneTimeCode
			case "plain": .username
			default: .name
			}
	}

	func textFieldShouldReturn(_ textField: UITextField) -> Bool {
		(configuration as? Field)?.returned()
		return false
	}
}

/// A picture pressed alone where its row names an action for it, dimmed while it is held, else
/// only shown.
final class Picture: UIButton {
	private var pressed: () -> Void = {}

	init() {
		super.init(frame: .zero)
		contentHorizontalAlignment = .fill
		contentVerticalAlignment = .fill
		imageView?.contentMode = .scaleAspectFit
		addAction(UIAction { [weak self] _ in self?.pressed() }, for: .primaryActionTriggered)
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	func show(_ image: UIImage?, action: String?, pressed: @escaping () -> Void) {
		setImage(image, for: .normal)
		self.pressed = pressed
		isUserInteractionEnabled = action != nil
		isAccessibilityElement = action != nil
		accessibilityLabel = action
		accessibilityTraits = .button
	}
}

/// A person's own row at the top of a screen, their face beside their name and a line under it,
/// the face alone pressed where the row names an action for it.
struct Person: UIContentConfiguration {
	var image: UIImage?
	var title: String
	var subtitle: String?
	var action: String?
	var pressed: () -> Void

	func makeContentView() -> any UIView & UIContentView { PersonView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Person { self }
}

final class PersonView: UIView, UIContentView {
	private let picture = Picture()
	private let title = UILabel()
	private let subtitle = UILabel()

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Person) {
		self.configuration = configuration
		super.init(frame: .zero)
		title.font = .preferredFont(forTextStyle: .title2).bold
		subtitle.font = .preferredFont(forTextStyle: .subheadline)
		subtitle.textColor = .secondaryLabel
		for label in [title, subtitle] {
			label.numberOfLines = 0
			label.adjustsFontForContentSizeCategory = true
		}
		let words = UIStackView(arrangedSubviews: [title, subtitle])
		words.axis = .vertical
		words.spacing = 2
		let row = UIStackView(arrangedSubviews: [picture, words])
		row.alignment = .center
		row.spacing = 14
		row.translatesAutoresizingMaskIntoConstraints = false
		addSubview(row)
		NSLayoutConstraint.activate([
			picture.widthAnchor.constraint(equalToConstant: 60),
			picture.heightAnchor.constraint(equalToConstant: 60),
			row.topAnchor.constraint(equalTo: topAnchor, constant: 12),
			row.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -12),
			row.leadingAnchor.constraint(equalTo: leadingAnchor, constant: Inset.side),
			row.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -Inset.side),
		])
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let person = configuration as? Person else { return }
		picture.show(person.image, action: person.action, pressed: person.pressed)
		title.text = person.title
		subtitle.text = person.subtitle
		subtitle.isHidden = person.subtitle == nil
	}
}

/// A value beside its title on one line, the title whole and the value cut in its middle where
/// the two do not fit, as an address is read by both of its ends.
struct Value: UIContentConfiguration {
	var title: String
	var value: String

	func makeContentView() -> any UIView & UIContentView { ValueView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Value { self }
}

final class ValueView: UIView, UIContentView {
	private let title = UILabel()
	private let value = UILabel()

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Value) {
		self.configuration = configuration
		super.init(frame: .zero)
		for label in [title, value] {
			label.font = .preferredFont(forTextStyle: .body)
			label.adjustsFontForContentSizeCategory = true
			label.translatesAutoresizingMaskIntoConstraints = false
			addSubview(label)
		}
		value.textColor = .secondaryLabel
		value.textAlignment = .right
		value.lineBreakMode = .byTruncatingMiddle
		title.setContentCompressionResistancePriority(.required, for: .horizontal)
		title.setContentHuggingPriority(.required, for: .horizontal)
		value.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
		// As short as the words and the list's row height let it be, so its height is settled.
		let fitted = heightAnchor.constraint(equalToConstant: 0)
		fitted.priority = .fittingSizeLevel
		NSLayoutConstraint.activate([
			fitted,
			title.leadingAnchor.constraint(equalTo: leadingAnchor, constant: Inset.side),
			title.centerYAnchor.constraint(equalTo: centerYAnchor),
			value.leadingAnchor.constraint(greaterThanOrEqualTo: title.trailingAnchor, constant: 16),
			value.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -Inset.side),
			value.firstBaselineAnchor.constraint(equalTo: title.firstBaselineAnchor),
			title.topAnchor.constraint(greaterThanOrEqualTo: topAnchor, constant: 12),
			heightAnchor.constraint(greaterThanOrEqualToConstant: 52),
		])
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let typed = configuration as? Value else { return }
		title.text = typed.title
		value.text = typed.value
	}
}

/// A row's words over a bar of how much of a span is left, as a token's life to its roll, its
/// value at the trailing edge of its title and the bar in orange where it ran out late.
struct Meter: UIContentConfiguration {
	var title: String
	var subtitle: String?
	var value: String?
	var progress: Float
	var late: Bool
	/// Whether it leads on, its chevron then ending its second line so the value keeps the edge.
	var leads: Bool

	func makeContentView() -> any UIView & UIContentView { MeterView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Meter { self }
}

final class MeterView: UIView, UIContentView {
	private let title = UILabel()
	private let value = UILabel()
	private let subtitle = UILabel()
	private let bar = UIProgressView(progressViewStyle: .default)
	/// The list's own chevron, drawn here beside the bar where the row leads on.
	private let chevron = UIImageView(
		image: UIImage(
			systemName: "chevron.forward",
			withConfiguration: UIImage.SymbolConfiguration(textStyle: .footnote, scale: .medium)
				.applying(UIImage.SymbolConfiguration(weight: .semibold))))
	private var subtitleToEdge: NSLayoutConstraint!
	private var subtitleToChevron: NSLayoutConstraint!

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Meter) {
		self.configuration = configuration
		super.init(frame: .zero)
		title.font = .preferredFont(forTextStyle: .body)
		value.font = .preferredFont(forTextStyle: .subheadline)
		subtitle.font = .preferredFont(forTextStyle: .subheadline)
		for label in [title, value, subtitle] {
			label.adjustsFontForContentSizeCategory = true
			label.translatesAutoresizingMaskIntoConstraints = false
			addSubview(label)
		}
		value.textAlignment = .right
		subtitle.textColor = .secondaryLabel
		subtitle.numberOfLines = 0
		bar.translatesAutoresizingMaskIntoConstraints = false
		addSubview(bar)
		chevron.tintColor = .tertiaryLabel
		chevron.translatesAutoresizingMaskIntoConstraints = false
		addSubview(chevron)
		subtitleToEdge = subtitle.trailingAnchor.constraint(equalTo: value.trailingAnchor)
		subtitleToChevron = subtitle.trailingAnchor.constraint(
			lessThanOrEqualTo: chevron.leadingAnchor, constant: -8)
		title.setContentCompressionResistancePriority(.required, for: .horizontal)
		value.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
		NSLayoutConstraint.activate([
			title.leadingAnchor.constraint(equalTo: leadingAnchor, constant: Inset.side),
			title.topAnchor.constraint(equalTo: topAnchor, constant: 11),
			value.leadingAnchor.constraint(greaterThanOrEqualTo: title.trailingAnchor, constant: 12),
			value.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -Inset.side),
			value.firstBaselineAnchor.constraint(equalTo: title.firstBaselineAnchor),
			subtitle.leadingAnchor.constraint(equalTo: title.leadingAnchor),
			subtitle.topAnchor.constraint(equalTo: title.bottomAnchor, constant: 2),
			bar.leadingAnchor.constraint(equalTo: title.leadingAnchor),
			bar.trailingAnchor.constraint(equalTo: value.trailingAnchor),
			bar.topAnchor.constraint(equalTo: subtitle.bottomAnchor, constant: 8),
			// In line with the list's own chevrons, which stand a little in from the words' edge.
			chevron.trailingAnchor.constraint(equalTo: value.trailingAnchor, constant: -3),
			chevron.centerYAnchor.constraint(equalTo: subtitle.centerYAnchor),
			bar.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -12),
		])
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let typed = configuration as? Meter else { return }
		title.text = typed.title
		value.text = typed.value
		subtitle.text = typed.subtitle
		value.textColor = typed.late ? .systemOrange : .secondaryLabel
		bar.progressTintColor = typed.late ? .systemOrange : nil
		bar.progress = max(0, min(1, typed.progress))
		chevron.isHidden = !typed.leads
		subtitleToChevron.isActive = typed.leads
		subtitleToEdge.isActive = !typed.leads
		bar.accessibilityLabel = typed.value
	}
}

extension UIFont {
	/// The same font in its bold weight.
	var bold: UIFont {
		fontDescriptor.withSymbolicTraits(.traitBold).map { UIFont(descriptor: $0, size: 0) } ?? self
	}
}
