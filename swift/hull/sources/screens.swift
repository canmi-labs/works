import UIKit

/// Screens the page describes and UIKit draws as the system's own, grouped lists in a navigation
/// stack, the page sending the whole stack and the shell pushing and popping to it.
@MainActor
final class Screens: NSObject, UINavigationControllerDelegate {
	struct Screen: Decodable, Equatable {
		let id: String
		let title: String
		let sections: [Section]
	}

	struct Section: Decodable, Equatable {
		let id: String
		let title: String?
		let footer: String?
		let rows: [Row]
	}

	struct Row: Decodable, Equatable {
		/// A row leading on with a chevron, a button, a switch, or a person's own at the top.
		enum Kind: String, Decodable {
			case link
			case button
			case toggle
			case profile
		}

		let id: String
		let kind: Kind
		let title: String
		let subtitle: String?
		/// What it holds, in the secondary color at its trailing edge.
		let value: String?
		/// The page's own drawing, a PNG data URL at three times its points.
		let icon: String?
		/// The tile under the icon, a system color by its name, the icon drawn white on it.
		let tint: String?
		let destructive: Bool
		let on: Bool

		enum CodingKeys: String, CodingKey {
			case id, kind, title, subtitle, value, icon, tint, destructive, on
		}

		init(from decoder: any Decoder) throws {
			let container = try decoder.container(keyedBy: CodingKeys.self)
			id = try container.decode(String.self, forKey: .id)
			kind = try container.decodeIfPresent(Kind.self, forKey: .kind) ?? .link
			title = try container.decode(String.self, forKey: .title)
			subtitle = try container.decodeIfPresent(String.self, forKey: .subtitle)
			value = try container.decodeIfPresent(String.self, forKey: .value)
			icon = try container.decodeIfPresent(String.self, forKey: .icon)
			tint = try container.decodeIfPresent(String.self, forKey: .tint)
			destructive = try container.decodeIfPresent(Bool.self, forKey: .destructive) ?? false
			on = try container.decodeIfPresent(Bool.self, forKey: .on) ?? false
		}
	}

	enum Event {
		case select(screen: String, row: String)
		case toggle(screen: String, row: String, on: Bool)
		/// The person went back, by the button or the edge, to the stack as deep as `depth`.
		case back(depth: Int)
	}

	let navigation = UINavigationController()
	var send: (Event) -> Void = { _ in }
	private var controllers: [ScreenController] = []
	private var drawings: [String: UIImage] = [:]

	override init() {
		super.init()
		navigation.delegate = self
		navigation.navigationBar.prefersLargeTitles = true
		navigation.view.isHidden = true
	}

	/// The stack as the page sends it, the screens it keeps in place updated where they changed,
	/// the rest pushed or popped with the system's own motion, none hiding the screens altogether.
	func apply(_ stack: [Screen]) {
		let kept = zip(controllers, stack).prefix { $0.screen.id == $1.id }.count
		for (controller, screen) in zip(controllers, stack).prefix(kept) { controller.show(screen) }
		let made = stack.dropFirst(kept).map { ScreenController(screen: $0, screens: self) }
		let next = Array(controllers.prefix(kept)) + made
		let animated = !controllers.isEmpty && !stack.isEmpty && !navigation.view.isHidden
		controllers = next
		navigation.setViewControllers(next, animated: animated)
		navigation.view.isHidden = stack.isEmpty
	}

	func navigationController(
		_ navigationController: UINavigationController, didShow _: UIViewController, animated _: Bool
	) {
		// Gone back by the person rather than the page, which is told how deep it now is.
		let shown = navigationController.viewControllers.compactMap { $0 as? ScreenController }
		guard shown.count < controllers.count else { return }
		controllers = shown
		send(.back(depth: shown.count))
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
		navigationItem.title = screen.title
		navigationItem.largeTitleDisplayMode = .always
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
		navigationItem.title = screen.title
		if isViewLoaded { draw(animated: true, again: true) }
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
		let source = UICollectionViewDiffableDataSource<String, String>(collectionView: list) {
			list, path, key in
			list.dequeueConfiguredReusableCell(using: cell, for: path, item: key)
		}
		let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionHeader
		) { [weak self] view, _, path in
			var content = UIListContentConfiguration.groupedHeader()
			content.text = self?.screen.sections[safe: path.section]?.title
			view.contentConfiguration = content
		}
		let footer = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
			elementKind: UICollectionView.elementKindSectionFooter
		) { [weak self] view, _, path in
			var content = UIListContentConfiguration.groupedFooter()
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
			content.image = row.icon.flatMap { screens?.drawing($0) }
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
		case .link, .toggle:
			var content = UIListContentConfiguration.valueCell()
			content.text = row.title
			content.secondaryText = row.value
			content.image = tile(row)
			content.imageToTextPadding = 14
			cell.contentConfiguration = content
			if row.kind == .toggle {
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
				cell.accessories = [.disclosureIndicator()]
			}
		}
	}

	/// The row's icon drawn white on a rounded tile of its tint, in this appearance's colors.
	private func tile(_ row: Screens.Row) -> UIImage? {
		guard let icon = row.icon.flatMap({ screens?.drawing($0) }) else { return nil }
		let side: CGFloat = 30
		let ground = Screens.color(row.tint).resolvedColor(with: traitCollection)
		return UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { _ in
			ground.setFill()
			UIBezierPath(
				roundedRect: CGRect(x: 0, y: 0, width: side, height: side), cornerRadius: 7
			).fill()
			let glyph = 19.0
			let at = (side - glyph) / 2
			icon.withTintColor(.white, renderingMode: .alwaysOriginal)
				.draw(in: CGRect(x: at, y: at, width: glyph, height: glyph))
		}
	}

	func collectionView(_ collectionView: UICollectionView, didSelectItemAt path: IndexPath) {
		collectionView.deselectItem(at: path, animated: true)
		guard let key = source.itemIdentifier(for: path), let row = rows[key], row.kind != .toggle
		else { return }
		screens?.send(.select(screen: screen.id, row: row.id))
	}

	func collectionView(_ collectionView: UICollectionView, shouldHighlightItemAt path: IndexPath)
		-> Bool
	{
		guard let key = source.itemIdentifier(for: path) else { return false }
		return rows[key]?.kind != .toggle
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
