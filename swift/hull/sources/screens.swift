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
		/// The button at the bar's trailing edge, as an edit's Save, none where it has no such act.
		let button: Button?
		/// The words a search of the screen's rows shows while nothing is typed, none where it has
		/// no search.
		let search: String?
		let sections: [Section]
	}

	struct Button: Decodable, Equatable {
		let title: String
		let enabled: Bool?
		/// The action the system's sheet asks before a press is sent, with words of its own above it.
		let confirm: String?
		let warning: String?
	}

	struct Section: Decodable, Equatable {
		let id: String
		let title: String?
		let footer: String?
		/// What went wrong, said in red where the footer would stand.
		let problem: String?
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
			/// One of a list's options, checked where it is the one chosen.
			case choice
			/// Words the person types, told to the page as they change.
			case field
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
		/// What the sheet says above the action, where it asks more than the action's words.
		let warning: String?
		/// How a field takes words, `plain` for a handle typed as is, else as a name is written.
		let typing: String?
		/// The action pressing a person's or a head's picture takes, said to VoiceOver, none where the
		/// picture is only shown.
		let pictureAction: String?

		enum CodingKeys: String, CodingKey {
			case id, kind, title, subtitle, value, icon, iconDark, tint, destructive, on, confirm
			case warning, typing, pictureAction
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
			warning = try container.decodeIfPresent(String.self, forKey: .warning)
			typing = try container.decodeIfPresent(String.self, forKey: .typing)
			pictureAction = try container.decodeIfPresent(String.self, forKey: .pictureAction)
		}

		/// Whether a press of the whole row reaches the page, as a switch and a field take their own,
		/// a person's and a head's are shown with their picture alone pressed, and a value is read.
		var pressed: Bool { ![.toggle, .value, .hero, .field, .profile].contains(kind) }
	}

	/// Where a row stands, its section's id and its own, as rows of two sections may share an id.
	struct Place {
		let section: String
		let row: String

		init(_ key: String) {
			let parts = key.split(separator: "\u{1F}", maxSplits: 1, omittingEmptySubsequences: false)
			section = String(parts.first ?? "")
			row = String(parts.count > 1 ? parts[1] : "")
		}
	}

	enum Event {
		case select(screen: String, row: Place)
		case toggle(screen: String, row: Place, on: Bool)
		/// The person went back, by the button or the edge, the stack of `tab` now as deep as `depth`.
		case back(tab: String?, depth: Int)
		/// A field's words as they now stand.
		case edit(screen: String, row: Place, text: String)
		/// The bar's button pressed, confirmed first where it asks so.
		case button(screen: String)
		/// A person's or a head's picture pressed, where the row names an action for it.
		case picture(screen: String, row: Place)
		/// The words searched for as they now stand, empty once the search is put away.
		case search(screen: String, text: String)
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
		// A screen leaving puts its search away first, as the navigation holds a searching one still.
		for gone in held.controllers.dropFirst(kept) { gone.endSearch() }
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
final class ScreenController: UIViewController, UICollectionViewDelegate, UISearchResultsUpdating {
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
		trailing(screen)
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
		// Only rows coming or going move, a check or a value changing in place at once.
		let moved = snapshot.itemIdentifiers != source.snapshot().itemIdentifiers
		source.apply(snapshot, animatingDifferences: animated && moved)
		if again { rewordSections() }
	}

	/// Each section with the system's grouped header and footer where it has them.
	private func layout() -> UICollectionViewCompositionalLayout {
		UICollectionViewCompositionalLayout { [weak self] index, environment in
			var configuration = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
			let section = self?.screen.sections[safe: index]
			configuration.headerMode = section?.title == nil ? .none : .supplementary
			let foot = section?.problem ?? section?.footer
			configuration.footerMode = foot == nil ? .none : .supplementary
			return .list(using: configuration, layoutEnvironment: environment)
		}
	}

	private func makeSource() -> UICollectionViewDiffableDataSource<String, String> {
		let cell = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			self.configure(cell, as: row, at: key)
		}
		// A button's cell apart, as it reads as one button rather than a row of words.
		let button = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			self.configure(cell, as: row, at: key)
			cell.isAccessibilityElement = true
			cell.accessibilityLabel = row.title
			cell.accessibilityTraits = .button
		}
		// A head's cell apart, standing on the screen's own ground rather than in a group.
		let hero = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			cell.backgroundConfiguration = .clear()
			// A tinted head is a tile, else the page's own picture, as a person's face, as drawn.
			let image =
				row.tint == nil ? self.drawing(row) : self.tile(row, side: 64, glyph: 38, corner: 15)
			let screen = self.screen.id
			cell.contentConfiguration = Hero(
				image: image, side: row.tint == nil ? 80 : 64, title: row.title, subtitle: row.subtitle,
				action: row.pictureAction,
				pressed: { [weak self] in self?.screens?.send(.picture(screen: screen, row: .init(key))) })
			cell.accessories = []
		}
		// A field's cell apart, its words the person's own while they type.
		let field = UICollectionView.CellRegistration<UICollectionViewListCell, String> {
			[weak self] cell, _, key in
			guard let self, let row = self.rows[key] else { return }
			let screen = self.screen.id
			cell.contentConfiguration = Field(
				text: row.value ?? "", placeholder: row.title, plain: row.typing == "plain",
				edited: { [weak self] text in
					self?.screens?.send(.edit(screen: screen, row: .init(key), text: text))
				},
				returned: { [weak self] in self?.pressButton() })
			cell.accessories = []
		}
		let source = UICollectionViewDiffableDataSource<String, String>(collectionView: list) {
			[weak self] list, path, key in
			switch self?.rows[key]?.kind {
			case .button: list.dequeueConfiguredReusableCell(using: button, for: path, item: key)
			case .hero: list.dequeueConfiguredReusableCell(using: hero, for: path, item: key)
			case .field: list.dequeueConfiguredReusableCell(using: field, for: path, item: key)
			default: list.dequeueConfiguredReusableCell(using: cell, for: path, item: key)
			}
		}
		let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionHeader
		) { [weak self] view, kind, path in self?.word(view, kind, path) }
		let footer = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionFooter
		) { [weak self] view, kind, path in self?.word(view, kind, path) }
		source.supplementaryViewProvider = { list, kind, path in
			kind == UICollectionView.elementKindSectionHeader
				? list.dequeueConfiguredReusableSupplementary(using: header, for: path)
				: list.dequeueConfiguredReusableSupplementary(using: footer, for: path)
		}
		return source
	}

	/// A section's header or its footer, the footer its problem in red where it has one.
	private func word(_ view: UICollectionViewListCell, _ kind: String, _ path: IndexPath) {
		let section = screen.sections[safe: path.section]
		guard kind == UICollectionView.elementKindSectionFooter else {
			var content = UIListContentConfiguration.header()
			content.text = section?.title
			view.contentConfiguration = content
			return
		}
		var content = UIListContentConfiguration.footer()
		content.text = section?.problem ?? section?.footer
		if section?.problem != nil { content.textProperties.color = .systemRed }
		view.contentConfiguration = content
	}

	/// The headers and footers in sight said anew, as a snapshot reconfigures its rows alone.
	private func rewordSections() {
		for kind in [
			UICollectionView.elementKindSectionHeader, UICollectionView.elementKindSectionFooter,
		] {
			for path in list.indexPathsForVisibleSupplementaryElements(ofKind: kind) {
				guard
					let view = list.supplementaryView(forElementKind: kind, at: path)
						as? UICollectionViewListCell
				else { continue }
				word(view, kind, path)
			}
		}
		list.collectionViewLayout.invalidateLayout()
	}

	private func configure(_ cell: UICollectionViewListCell, as row: Screens.Row, at key: String) {
		switch row.kind {
		case .profile:
			let screen = screen.id
			// A face in waiting while the picture comes, so the row stands at its height at once.
			cell.contentConfiguration = Person(
				image: drawing(row) ?? face(), title: row.title, subtitle: row.subtitle,
				action: row.pictureAction,
				pressed: { [weak self] in self?.screens?.send(.picture(screen: screen, row: .init(key))) })
			cell.accessories = []
		case .button:
			var content = UIListContentConfiguration.cell()
			content.text = row.title
			content.textProperties.alignment = .center
			content.textProperties.color = row.destructive ? .systemRed : .tintColor
			cell.contentConfiguration = content
			cell.accessories = []
		case .hero, .field:
			break
		case .link, .toggle, .value, .choice:
			// A subtitle stands under the title, the value then a label of its own at the edge.
			var content =
				row.subtitle == nil ? UIListContentConfiguration.valueCell() : .subtitleCell()
			content.text = row.title
			// An icon with no tile is a value's mark beside it, or else a picture stood as drawn.
			let mark = row.kind == .value && row.tint == nil ? drawing(row) : nil
			let picture = row.kind != .value && row.tint == nil ? drawing(row) : nil
			content.image = mark == nil ? picture ?? tile(row) : nil
			if picture != nil {
				content.imageProperties.maximumSize = CGSize(width: 32, height: 32)
				content.imageProperties.reservedLayoutSize = CGSize(width: 32, height: 32)
			}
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
			} else if row.kind == .choice {
				cell.accessories = trailing + (row.on ? [.checkmark()] : [])
			} else if row.kind == .toggle {
				let toggle = UISwitch()
				toggle.isOn = row.on
				let screen = screen.id
				toggle.addAction(
					UIAction { [weak self, weak toggle] _ in
						self?.screens?.send(.toggle(screen: screen, row: .init(key), on: toggle?.isOn ?? false))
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
			screens?.send(.select(screen: screen, row: .init(key)))
			return
		}
		ask(
			confirm, warning: row.warning, destructive: row.destructive,
			from: collectionView.cellForItem(at: path)
		) { [weak self] in self?.screens?.send(.select(screen: screen, row: .init(key))) }
	}

	/// Asks once more in the system's own sheet, `then` told only once the action is confirmed.
	private func ask(
		_ action: String, warning: String?, destructive: Bool,
		from source: UIPopoverPresentationControllerSourceItem?,
		then: @escaping () -> Void
	) {
		let sheet = UIAlertController(title: nil, message: warning, preferredStyle: .actionSheet)
		sheet.addAction(
			UIAlertAction(title: action, style: destructive ? .destructive : .default) { _ in then() })
		sheet.addAction(UIAlertAction(title: "Cancel", style: .cancel))
		sheet.popoverPresentationController?.sourceItem = source
		present(sheet, animated: true)
	}

	/// The bar's trailing corner, the screen's button where it has one, else its search, one turning
	/// into the other in the system's own glass, as an edit's Save stands where its search stood.
	private func trailing(_ screen: Screens.Screen) {
		let animated = view.window != nil
		if let button = screen.button {
			navigationItem.searchController?.isActive = false
			let item =
				saveItem
				?? UIBarButtonItem(
					title: nil, style: .prominent, target: self, action: #selector(pressButton))
			item.title = button.title
			item.isEnabled = button.enabled ?? true
			saveItem = item
			navigationItem.setRightBarButtonItems([item], animated: animated)
			// Its search waits while the button stands, as it would otherwise place itself beside it.
			navigationItem.searchController = nil
			return
		}
		guard let words = screen.search else {
			navigationItem.searchController?.isActive = false
			navigationItem.searchController = nil
			navigationItem.setRightBarButtonItems([], animated: animated)
			return
		}
		let search = searching ?? UISearchController(searchResultsController: nil)
		search.searchResultsUpdater = self
		search.obscuresBackgroundDuringPresentation = false
		search.searchBar.placeholder = words
		searching = search
		navigationItem.searchController = search
		navigationItem.preferredSearchBarPlacement = .integratedButton
		// In the bar's trailing corner, as the shell's own bar of tabs would cover a toolbar's.
		navigationItem.searchBarPlacementAllowsToolbarIntegration = false
		navigationItem.hidesSearchBarWhenScrolling = false
		navigationItem.setRightBarButtonItems(
			[navigationItem.searchBarPlacementBarButtonItem], animated: animated)
	}

	/// The screen's button and its search, kept while the other stands in their place.
	private var saveItem: UIBarButtonItem?
	private var searching: UISearchController?

	/// Puts the search away, as the screen leaves.
	func endSearch() {
		navigationItem.searchController?.isActive = false
	}

	func updateSearchResults(for search: UISearchController) {
		screens?.send(.search(screen: screen.id, text: search.searchBar.text ?? ""))
	}

	/// The bar's button pressed, or a field's return standing for it while it may be pressed.
	@objc private func pressButton() {
		guard let button = screen.button, button.enabled ?? true else { return }
		let screen = screen.id
		guard let confirm = button.confirm else {
			screens?.send(.button(screen: screen))
			return
		}
		ask(
			confirm, warning: button.warning, destructive: false,
			from: navigationItem.rightBarButtonItem
		) { [weak self] in self?.screens?.send(.button(screen: screen)) }
	}

	/// The first field the screen holds, typed into as it shows, as the system's own edits begin.
	override func viewDidAppear(_ animated: Bool) {
		super.viewDidAppear(animated)
		Self.firstField(in: list)?.becomeFirstResponder()
	}

	private static func firstField(in view: UIView) -> UITextField? {
		if let field = view as? UITextField { return field }
		return view.subviews.lazy.compactMap { firstField(in: $0) }.first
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

/// How far a view of the shell's own stands in from its row's edges, as the system's own rows do,
/// fixed rather than the margins a cell hands down, which differ between devices.
private enum Inset {
	static let side: CGFloat = 20
}

/// A screen's own head, its icon large over its title and a line under it, centered on the
/// screen's ground as the system's own details of a device stand.
private struct Hero: UIContentConfiguration {
	var image: UIImage?
	var side: CGFloat
	var title: String
	var subtitle: String?
	var action: String?
	var pressed: () -> Void

	func makeContentView() -> any UIView & UIContentView { HeroView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Hero { self }
}

private final class HeroView: UIView, UIContentView {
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
private struct Field: UIContentConfiguration {
	var text: String
	var placeholder: String
	var plain: Bool
	var edited: (String) -> Void
	var returned: () -> Void

	func makeContentView() -> any UIView & UIContentView { FieldView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Field { self }
}

private final class FieldView: UIView, UIContentView, UITextFieldDelegate {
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
		// The person's words while they type, as the page's echo of them comes a step behind.
		if !field.isFirstResponder, field.text != typed.text { field.text = typed.text }
		field.placeholder = typed.placeholder
		field.autocapitalizationType = typed.plain ? .none : .words
		field.autocorrectionType = typed.plain ? .no : .default
		field.spellCheckingType = typed.plain ? .no : .default
		field.textContentType = typed.plain ? .username : .name
	}

	func textFieldShouldReturn(_ textField: UITextField) -> Bool {
		(configuration as? Field)?.returned()
		return false
	}
}

/// A picture pressed alone where its row names an action for it, dimmed while it is held, else
/// only shown.
private final class Picture: UIButton {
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
private struct Person: UIContentConfiguration {
	var image: UIImage?
	var title: String
	var subtitle: String?
	var action: String?
	var pressed: () -> Void

	func makeContentView() -> any UIView & UIContentView { PersonView(configuration: self) }
	func updated(for state: any UIConfigurationState) -> Person { self }
}

private final class PersonView: UIView, UIContentView {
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
