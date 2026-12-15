import UIKit

/// Screens the page describes and UIKit draws as the system's own, grouped lists in a navigation
/// stack for each tab, the page sending a whole stack and the shell pushing and popping to it.
@MainActor
final class Screens: NSObject, UINavigationControllerDelegate {
	struct Screen: Decodable, Equatable {
		let id: String
		let title: String
		/// `inline` for a title small in the bar, as a screen led by its own `hero` has, else large.
		let heading: String?
		let sections: [Section]
	}

	struct Section: Decodable, Equatable {
		let id: String
		let title: String?
		let footer: String?
		let rows: [Row]
	}

	struct Row: Decodable, Equatable {
		/// A row leading on with a chevron, a button, a switch, a person's own at the top, a value
		/// read and copied but never pressed, or a screen's own head, its icon large over its words.
		enum Kind: String, Decodable {
			case link
			case button
			case toggle
			case profile
			case value
			case hero
		}

		let id: String
		let kind: Kind
		let title: String
		let subtitle: String?
		/// What it holds, in the secondary color at its trailing edge.
		let value: String?
		/// The page's own drawing, a PNG data URL at three times its points, a mark beside a value
		/// where it has no tile.
		let icon: String?
		/// The drawing in the dark appearance, where it differs from `icon`.
		let iconDark: String?
		/// The tile under the icon, a system color by its name, the icon drawn white on it.
		let tint: String?
		let destructive: Bool
		let on: Bool
		/// The words of the action the person confirms in the system's sheet before a press is sent.
		let confirm: String?

		enum CodingKeys: String, CodingKey {
			case id, kind, title, subtitle, value, icon, iconDark, tint, destructive, on, confirm
		}

		init(from decoder: any Decoder) throws {
			let container = try decoder.container(keyedBy: CodingKeys.self)
			id = try container.decode(String.self, forKey: .id)
			kind = try container.decodeIfPresent(Kind.self, forKey: .kind) ?? .link
			title = try container.decode(String.self, forKey: .title)
			subtitle = try container.decodeIfPresent(String.self, forKey: .subtitle)
			value = try container.decodeIfPresent(String.self, forKey: .value)
			icon = try container.decodeIfPresent(String.self, forKey: .icon)
			iconDark = try container.decodeIfPresent(String.self, forKey: .iconDark)
			tint = try container.decodeIfPresent(String.self, forKey: .tint)
			destructive = try container.decodeIfPresent(Bool.self, forKey: .destructive) ?? false
			on = try container.decodeIfPresent(Bool.self, forKey: .on) ?? false
			confirm = try container.decodeIfPresent(String.self, forKey: .confirm)
		}

		/// Whether a press reaches the page, as a switch takes its own and a value and a head none.
		var pressed: Bool { kind != .toggle && kind != .value && kind != .hero }
	}

	enum Event {
		case select(screen: String, row: String)
		case toggle(screen: String, row: String, on: Bool)
		/// The person went back, by the button or the edge, the stack of `tab` now as deep as `depth`.
		case back(tab: String?, depth: Int)
	}

	/// One stack, kept whole with its navigation while its tab is not the one chosen.
	@MainActor
	private final class Stack {
		let navigation = UINavigationController()
		var controllers: [ScreenController] = []
	}

	/// Where every stack stands, placed by the shell over its WebView, hidden while the tab chosen
	/// has none.
	let container = UIViewController()
	var send: (Event) -> Void = { _ in }
	/// Each tab's stack by the tab's id, a page under no tabs keeping its own under the empty one.
	private var stacks: [String: Stack] = [:]
	/// The tab chosen, whose stack is the one shown.
	private var tab: String?
	private var drawings: [String: UIImage] = [:]

	override init() {
		super.init()
		container.view.isHidden = true
	}

	/// The stack the page sends for `tab`, kept screens updated in place and the rest pushed or
	/// popped with the system's own motion, an empty one letting the tab's stack go.
	func apply(_ stack: [Screen], tab: String?) {
		let key = tab ?? ""
		guard !stack.isEmpty else {
			drop(key)
			arrange()
			return
		}
		let held = stacks[key] ?? make(key)
		let kept = zip(held.controllers, stack).prefix { $0.screen.id == $1.id }.count
		for (controller, screen) in zip(held.controllers, stack).prefix(kept) {
			controller.show(screen)
		}
		let made = stack.dropFirst(kept).map { ScreenController(screen: $0, screens: self) }
		let next = Array(held.controllers.prefix(kept)) + made
		let animated = !held.controllers.isEmpty && held === shown && !container.view.isHidden
		// Only a screen come or gone moves the stack, as setting it again ends a push in flight.
		let moved =
			next.count != held.controllers.count || zip(next, held.controllers).contains { $0 !== $1 }
		held.controllers = next
		if moved { held.navigation.setViewControllers(next, animated: animated) }
		arrange()
	}

	/// Shows the stack of `tab` the moment the person chooses it, before the page has followed.
	func select(tab: String?) {
		guard tab != self.tab else { return }
		self.tab = tab
		arrange()
	}

	/// Lets every stack go, as a page navigated away from leaves them.
	func clear() {
		for key in stacks.keys { drop(key) }
		arrange()
	}

	private var shown: Stack? { stacks[tab ?? ""] }

	private func make(_ key: String) -> Stack {
		let held = Stack()
		held.navigation.delegate = self
		held.navigation.navigationBar.prefersLargeTitles = true
		container.addChild(held.navigation)
		held.navigation.view.frame = container.view.bounds
		held.navigation.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		container.view.addSubview(held.navigation.view)
		held.navigation.didMove(toParent: container)
		stacks[key] = held
		return held
	}

	private func drop(_ key: String) {
		guard let held = stacks.removeValue(forKey: key) else { return }
		held.navigation.willMove(toParent: nil)
		held.navigation.view.removeFromSuperview()
		held.navigation.removeFromParent()
	}

	/// The chosen tab's stack alone in sight, the rest kept as they stand.
	private func arrange() {
		let shown = shown
		for held in stacks.values { held.navigation.view.isHidden = held !== shown }
		container.view.isHidden = shown == nil
	}

	func navigationController(
		_ navigationController: UINavigationController, didShow _: UIViewController, animated _: Bool
	) {
		// Gone back by the person rather than the page, which is told how deep it now is.
		guard let (key, held) = stacks.first(where: { $0.value.navigation === navigationController })
		else { return }
		let standing = navigationController.viewControllers.compactMap { $0 as? ScreenController }
		guard standing.count < held.controllers.count else { return }
		held.controllers = standing
		send(.back(tab: key.isEmpty ? nil : key, depth: standing.count))
	}

	/// The page's drawing `url` names, read once and kept.
	func drawing(_ url: String) -> UIImage? {
		if let known = drawings[url] { return known }
		guard let comma = url.firstIndex(of: ","),
			let data = Data(base64Encoded: String(url[url.index(after: comma)...])),
			let image = UIImage(data: data, scale: 3)
		else { return nil }
		drawings[url] = image
		return image
	}

	/// The system color `name` names, gray where it names none, as a tile's ground.
	static func color(_ name: String?) -> UIColor {
		switch name {
		case "blue": .systemBlue
		case "green": .systemGreen
		case "indigo": .systemIndigo
		case "orange": .systemOrange
		case "pink": .systemPink
		case "purple": .systemPurple
		case "red": .systemRed
		case "teal": .systemTeal
		case "cyan": .systemCyan
		case "mint": .systemMint
		case "yellow": .systemYellow
		case "brown": .systemBrown
		default: .systemGray
		}
	}
}

/// One screen of the stack, a grouped list as the system's settings draw theirs.
@MainActor
final class ScreenController: UIViewController, UICollectionViewDelegate {
	private(set) var screen: Screens.Screen
	private weak var screens: Screens?
	private var list: UICollectionView!
	private var source: UICollectionViewDiffableDataSource<String, String>!
	/// The rows by their key, a section's id and the row's, as the source names its items.
	private var rows: [String: Screens.Row] = [:]

	init(screen: Screens.Screen, screens: Screens) {
		self.screen = screen
		self.screens = screens
		super.init(nibName: nil, bundle: nil)
		title(screen)
	}

	private static func heading(_ screen: Screens.Screen) -> UINavigationItem.LargeTitleDisplayMode {
		screen.heading == "inline" ? .never : .always
	}

	/// The bar's own words while a head shows the title, faded in as the head scrolls under the bar.
	private var barTitle: UILabel?

	/// The screen's title, kept for the back button and VoiceOver, shown in the bar at once or, under
	/// a head that says it already, only once the head has gone under the bar.
	private func title(_ screen: Screens.Screen) {
		navigationItem.title = screen.title
		navigationItem.largeTitleDisplayMode = Self.heading(screen)
		guard screen.sections.first?.rows.first?.kind == .hero else {
			navigationItem.titleView = nil
			barTitle = nil
			return
		}
		let label = barTitle ?? UILabel()
		label.text = screen.title
		label.font = .preferredFont(forTextStyle: .headline)
		label.adjustsFontForContentSizeCategory = true
		label.alpha = barTitle?.alpha ?? 0
		guard barTitle == nil else { return }
		barTitle = label
		// Held in a view of its own, as the bar fades its title view in as it is pushed.
		let holder = UIView()
		label.translatesAutoresizingMaskIntoConstraints = false
		holder.addSubview(label)
		NSLayoutConstraint.activate([
			label.topAnchor.constraint(equalTo: holder.topAnchor),
			label.bottomAnchor.constraint(equalTo: holder.bottomAnchor),
			label.leadingAnchor.constraint(equalTo: holder.leadingAnchor),
			label.trailingAnchor.constraint(equalTo: holder.trailingAnchor),
		])
		navigationItem.titleView = holder
	}

	/// How far the head's title has gone under the bar, from none to the whole of its last points,
	/// read in the list's own terms, as the screen's place moves while it is pushed.
	private func revealTitle() {
		guard let barTitle, let list,
			let head = list.layoutAttributesForItem(at: IndexPath(item: 0, section: 0))
		else { return }
		// Where the bar's foot stands in the list, and where the head's title ends, over its one line.
		let bar = list.contentOffset.y + list.adjustedContentInset.top
		let title = head.frame.maxY - 24
		barTitle.alpha = min(max((bar - title) / 16, 0), 1)
	}

	func scrollViewDidScroll(_ scrollView: UIScrollView) {
		revealTitle()
	}

	// Judged again once laid out, as a scroll during the first layout reads the head unplaced.
	override func viewDidLayoutSubviews() {
		super.viewDidLayoutSubviews()
		revealTitle()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	override func viewDidLoad() {
		super.viewDidLoad()
		view.backgroundColor = .systemGroupedBackground
		list = UICollectionView(frame: view.bounds, collectionViewLayout: layout())
		list.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		list.backgroundColor = .systemGroupedBackground
		list.delegate = self
		view.addSubview(list)
		source = makeSource()
		draw(animated: false)
		// The tiles are drawn in the appearance's own colors, again as it changes.
		registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (self: Self, _) in
			self.draw(animated: false, again: true)
		}
	}

	/// The screen as the page sends it again, its changed rows drawn anew in place.
	func show(_ screen: Screens.Screen) {
		guard screen != self.screen else { return }
		self.screen = screen
		title(screen)
		if isViewLoaded {
			draw(animated: true, again: true)
			revealTitle()
		}
	}

	private static func key(_ section: Screens.Section, _ row: Screens.Row) -> String {
		"\(section.id)\u{1F}\(row.id)"
	}

	private func draw(animated: Bool, again: Bool = false) {
		let before = rows
		rows = [:]
		var snapshot = NSDiffableDataSourceSnapshot<String, String>()
		for section in screen.sections {
			snapshot.appendSections([section.id])
			let keys = section.rows.map { Self.key(section, $0) }
			for (key, row) in zip(keys, section.rows) { rows[key] = row }
			snapshot.appendItems(keys, toSection: section.id)
		}
		let changed = rows.filter { again || before[$0.key] != $0.value }.map(\.key)
		snapshot.reconfigureItems(changed.filter { snapshot.itemIdentifiers.contains($0) })
		source.apply(snapshot, animatingDifferences: animated)
	}

	/// Each section with the system's grouped header and footer where it has them.
	private func layout() -> UICollectionViewCompositionalLayout {
		UICollectionViewCompositionalLayout { [weak self] index, environment in
			var configuration = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
			let section = self?.screen.sections[safe: index]
			configuration.headerMode = section?.title == nil ? .none : .supplementary
			configuration.footerMode = section?.footer == nil ? .none : .supplementary
			return .list(using: configuration, layoutEnvironment: environment)
		}
	}

	private func makeSource() -> UICollectionViewDiffableDataSource<String, String> {
		let cell = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			self.configure(cell, as: row)
		}
		// A button's cell apart, as it reads as one button rather than a row of words.
		let button = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			self.configure(cell, as: row)
			cell.isAccessibilityElement = true
			cell.accessibilityLabel = row.title
			cell.accessibilityTraits = .button
		}
		// A head's cell apart, standing on the screen's own ground rather than in a group.
		let hero = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			cell.backgroundConfiguration = .clear()
			cell.contentConfiguration = Hero(
				image: self.tile(row, side: 64, glyph: 38, corner: 15), title: row.title,
				subtitle: row.subtitle)
			cell.accessories = []
		}
		let source = UICollectionViewDiffableDataSource<String, String>(collectionView: list) {
			[weak self] list, path, key in
			switch self?.rows[key]?.kind {
			case .button: list.dequeueConfiguredReusableCell(using: button, for: path, item: key)
			case .hero: list.dequeueConfiguredReusableCell(using: hero, for: path, item: key)
			default: list.dequeueConfiguredReusableCell(using: cell, for: path, item: key)
			}
		}
		let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionHeader
		) { [weak self] view, _, path in
			var content = UIListContentConfiguration.header()
			content.text = self?.screen.sections[safe: path.section]?.title
			view.contentConfiguration = content
		}
		let footer = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionFooter
		) { [weak self] view, _, path in
			var content = UIListContentConfiguration.footer()
			content.text = self?.screen.sections[safe: path.section]?.footer
			view.contentConfiguration = content
		}
		source.supplementaryViewProvider = { list, kind, path in
			kind == UICollectionView.elementKindSectionHeader
				? list.dequeueConfiguredReusableSupplementary(using: header, for: path)
				: list.dequeueConfiguredReusableSupplementary(using: footer, for: path)
		}
		return source
	}

	private func configure(_ cell: UICollectionViewListCell, as row: Screens.Row) {
		switch row.kind {
		case .profile:
			var content = UIListContentConfiguration.subtitleCell()
			content.text = row.title
			content.textProperties.font = .preferredFont(forTextStyle: .title2).bold
			content.secondaryText = row.subtitle
			content.secondaryTextProperties.color = .secondaryLabel
			// A face in waiting while the picture comes, so the row stands at its height at once.
			content.image = drawing(row) ?? face()
			content.imageProperties.maximumSize = CGSize(width: 60, height: 60)
			content.imageProperties.reservedLayoutSize = CGSize(width: 60, height: 60)
			content.imageProperties.cornerRadius = 30
			content.imageToTextPadding = 14
			content.directionalLayoutMargins = NSDirectionalEdgeInsets(
				top: 12, leading: 0, bottom: 12, trailing: 0)
			cell.contentConfiguration = content
			cell.accessories = [.disclosureIndicator()]
		case .button:
			var content = UIListContentConfiguration.cell()
			content.text = row.title
			content.textProperties.alignment = .center
			content.textProperties.color = row.destructive ? .systemRed : .tintColor
			cell.contentConfiguration = content
			cell.accessories = []
		case .hero:
			break
		case .link, .toggle, .value:
			// A subtitle stands under the title, the value then a label of its own at the edge.
			var content =
				row.subtitle == nil ? UIListContentConfiguration.valueCell() : .subtitleCell()
			content.text = row.title
			// An icon with no tile is a mark beside the value it names, as a provider's beside its name.
			let mark = row.tint == nil ? drawing(row) : nil
			content.image = mark == nil ? tile(row) : nil
			content.imageToTextPadding = 14
			content.directionalLayoutMargins.top = row.subtitle == nil ? 12 : 10
			content.directionalLayoutMargins.bottom = row.subtitle == nil ? 12 : 10
			var trailing: [UICellAccessory] = []
			if let subtitle = row.subtitle {
				content.secondaryText = subtitle
				content.secondaryTextProperties.color = .secondaryLabel
				if let value = row.value {
					trailing.append(.label(text: value, options: .init(tintColor: .secondaryLabel)))
				}
			} else if let mark, let value = row.value {
				content.secondaryAttributedText = Self.marked(
					value, mark, font: content.secondaryTextProperties.font)
			} else {
				content.secondaryText = row.value
			}
			cell.contentConfiguration = content
			if row.kind == .value {
				cell.accessories = trailing
			} else if row.kind == .toggle {
				let toggle = UISwitch()
				toggle.isOn = row.on
				let screen = screen.id
				toggle.addAction(
					UIAction { [weak self, weak toggle] _ in
						self?.screens?.send(.toggle(screen: screen, row: row.id, on: toggle?.isOn ?? false))
					}, for: .valueChanged)
				let accessory = UICellAccessory.CustomViewConfiguration(
					customView: toggle, placement: .trailing())
				cell.accessories = [.customView(configuration: accessory)]
			} else {
				cell.accessories = trailing + [.disclosureIndicator()]
			}
		}
	}

	/// The row's drawing for this appearance, its dark one where the appearance is dark.
	private func drawing(_ row: Screens.Row) -> UIImage? {
		let dark = traitCollection.userInterfaceStyle == .dark
		return ((dark ? row.iconDark : nil) ?? row.icon).flatMap { screens?.drawing($0) }
	}

	/// `value` led by `mark`, sized to the words and centered on their capitals.
	private static func marked(_ value: String, _ mark: UIImage, font: UIFont) -> NSAttributedString {
		let side = font.lineHeight * 0.85
		let attachment = NSTextAttachment(image: mark)
		attachment.bounds = CGRect(x: 0, y: (font.capHeight - side) / 2, width: side, height: side)
		let words = NSMutableAttributedString(attachment: attachment)
		words.append(NSAttributedString(string: "  \(value)"))
		return words
	}

	/// The row's icon drawn white on a rounded tile of its tint, in this appearance's colors, the
	/// tile alone while the icon is still coming, as the system's settings size theirs.
	private func tile(
		_ row: Screens.Row, side: CGFloat = 28, glyph: CGFloat = 20, corner: CGFloat = 7
	) -> UIImage? {
		let icon = drawing(row)
		guard icon != nil || row.tint != nil else { return nil }
		let tint = Screens.color(row.tint).resolvedColor(with: traitCollection)
		// The system's continuous corner, as its own icons round theirs, rather than a circle's arc.
		let ground = CALayer()
		ground.frame = CGRect(x: 0, y: 0, width: side, height: side)
		ground.backgroundColor = tint.cgColor
		ground.cornerRadius = corner
		ground.cornerCurve = .continuous
		return UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { context in
			ground.render(in: context.cgContext)
			let at = (side - glyph) / 2
			icon?.withTintColor(.white, renderingMode: .alwaysOriginal)
				.draw(in: CGRect(x: at, y: at, width: glyph, height: glyph))
		}
	}

	/// A person's figure on a round gray ground, standing for a picture not yet come.
	private func face() -> UIImage {
		let side: CGFloat = 60
		let ground = UIColor.systemGray3.resolvedColor(with: traitCollection)
		let figure = UIImage(
			systemName: "person.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 30))
		return UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { _ in
			ground.setFill()
			UIBezierPath(ovalIn: CGRect(x: 0, y: 0, width: side, height: side)).fill()
			guard let figure else { return }
			let size = figure.size
			figure.withTintColor(.white, renderingMode: .alwaysOriginal).draw(
				in: CGRect(
					x: (side - size.width) / 2, y: (side - size.height) / 2, width: size.width,
					height: size.height))
		}
	}

	func collectionView(_ collectionView: UICollectionView, didSelectItemAt path: IndexPath) {
		collectionView.deselectItem(at: path, animated: true)
		guard let key = source.itemIdentifier(for: path), let row = rows[key], row.pressed
		else { return }
		let screen = screen.id
		guard let confirm = row.confirm else {
			screens?.send(.select(screen: screen, row: row.id))
			return
		}
		// Asked once more in the system's own sheet, the press sent only once it is confirmed.
		let sheet = UIAlertController(title: nil, message: nil, preferredStyle: .actionSheet)
		sheet.addAction(
			UIAlertAction(title: confirm, style: row.destructive ? .destructive : .default) {
				[weak self] _ in self?.screens?.send(.select(screen: screen, row: row.id))
			})
		sheet.addAction(UIAlertAction(title: "Cancel", style: .cancel))
		sheet.popoverPresentationController?.sourceView = collectionView.cellForItem(at: path)
		present(sheet, animated: true)
	}

	/// A value's own menu, copying what it holds, as the system's settings copy theirs.
	func collectionView(
		_ collectionView: UICollectionView, contextMenuConfigurationForItemsAt paths: [IndexPath],
		point: CGPoint
	) -> UIContextMenuConfiguration? {
		guard let path = paths.first, let key = source.itemIdentifier(for: path),
			let row = rows[key], row.kind == .value, let held = row.value ?? row.subtitle
		else { return nil }
		return UIContextMenuConfiguration(actionProvider: { _ in
			UIMenu(children: [
				UIAction(title: "Copy", image: UIImage(systemName: "doc.on.doc")) { _ in
					UIPasteboard.general.string = held
				}
			])
		})
	}

	func collectionView(_ collectionView: UICollectionView, shouldHighlightItemAt path: IndexPath)
		-> Bool
	{
		guard let key = source.itemIdentifier(for: path) else { return false }
		return rows[key]?.pressed ?? false
	}
}

extension Array {
	fileprivate subscript(safe index: Int) -> Element? {
		indices.contains(index) ? self[index] : nil
	}
}

extension UIFont {
	/// The same font in its bold weight.
	fileprivate var bold: UIFont {
		fontDescriptor.withSymbolicTraits(.traitBold).map { UIFont(descriptor: $0, size: 0) } ?? self
	}
}

/// A screen's own head, its icon large over its title and a line under it, centered on the
/// screen's ground as the system's own details of a device stand.
private struct Hero: UIContentConfiguration {
	var image: UIImage?
	var title: String
	var subtitle: String?

	func makeContentView() -> any UIView & UIContentView { HeroView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Hero { self }
}

private final class HeroView: UIView, UIContentView {
	private let picture = UIImageView()
	private let title = UILabel()
	private let subtitle = UILabel()

	var configuration: any UIContentConfiguration {
		didSet { apply() }
	}

	init(configuration: Hero) {
		self.configuration = configuration
		super.init(frame: .zero)
		picture.contentMode = .scaleAspectFit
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
			picture.widthAnchor.constraint(equalToConstant: 64),
			picture.heightAnchor.constraint(equalToConstant: 64),
			column.topAnchor.constraint(equalTo: layoutMarginsGuide.topAnchor),
			column.bottomAnchor.constraint(equalTo: layoutMarginsGuide.bottomAnchor),
			column.leadingAnchor.constraint(equalTo: layoutMarginsGuide.leadingAnchor),
			column.trailingAnchor.constraint(equalTo: layoutMarginsGuide.trailingAnchor),
		])
		apply()
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	private func apply() {
		guard let hero = configuration as? Hero else { return }
		picture.image = hero.image
		picture.isHidden = hero.image == nil
		title.text = hero.title
		subtitle.text = hero.subtitle
		subtitle.isHidden = hero.subtitle == nil
	}
}
