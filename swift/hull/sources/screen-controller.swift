import UIKit

/// One screen of the stack, a grouped list as the system's settings draw theirs.
@MainActor
final class ScreenController: UIViewController, UICollectionViewDelegate, UISearchResultsUpdating,
	UISearchControllerDelegate
{
	private(set) var screen: Screens.Screen
	private weak var screens: Screens?
	private var list: UICollectionView!
	private var source: UICollectionViewDiffableDataSource<String, String>!
	/// The rows by their key, a section's id and the row's, as the source names its items.
	private var rows: [String: Screens.Row] = [:]
	/// Each toggle row's switch by the row's key, kept so a switch pressed slides on as the page
	/// sends the screen again, and one the page turns slides to its new place.
	private var switches: [String: UISwitch] = [:]

	/// What putting the sheet away does, where it stands in the system's sheet, on the sheet's own
	/// glass and as tall as its rows.
	private let close: (() -> Void)?
	private var sheeted: Bool { close != nil }
	/// The height its rows and bar last asked of the sheet, judged again as they change.
	private var fitted: CGFloat = 0

	/// The screen as the page sent it, before a head the list beside it repeats is left out.
	private var given: Screens.Screen
	/// The person the list beside it shows, by their name and address, whose head it leaves out.
	var listing: String? {
		didSet {
			guard listing != oldValue else { return }
			screen = Self.trimmed(given, listing: listing)
			title(screen)
			if isViewLoaded { draw(animated: false, again: true) }
		}
	}

	/// `screen` without a head saying the person the list beside it shows already, by the same name
	/// and address, as the profile beside the person at the list's top.
	private static func trimmed(_ screen: Screens.Screen, listing: String?) -> Screens.Screen {
		guard let listing else { return screen }
		let sections = screen.sections.compactMap { section -> Screens.Section? in
			let rows = section.rows.filter { !($0.kind == .hero && Self.who($0) == listing) }
			if rows.count == section.rows.count { return section }
			if rows.isEmpty && section.title == nil && section.footer == nil { return nil }
			var kept = section
			kept.rows = rows
			return kept
		}
		var trimmed = screen
		trimmed.sections = sections
		return trimmed
	}

	/// Whether it stands as the list in the split's leading column, in the system's sidebar, its
	/// rows leading on with no chevron and the one whose screen stands beside it chosen.
	var sidebar = false {
		didSet {
			guard sidebar != oldValue, isViewLoaded else { return }
			list.collectionViewLayout.invalidateLayout()
			view.backgroundColor = ground
			list.backgroundColor = ground
			draw(animated: false, again: true)
		}
	}
	/// The id of the screen standing beside it, its row the one chosen while it is the list.
	var beside: String? {
		didSet { if beside != oldValue { choose() } }
	}

	/// Its ground: a sheet's the system's glass, which shows only through a clear view, the
	/// sidebar's as the system's own Settings draws it, and a list's grouped.
	private var ground: UIColor {
		sheeted ? .clear : sidebar ? Self.sidebarGround : .systemGroupedBackground
	}

	/// The sidebar's ground, plain in the light and #141416 in the dark, a step under the system's
	/// secondary ground so it stands apart from the black beside it without reading grey.
	private static let sidebarGround = UIColor { traits in
		traits.userInterfaceStyle == .dark
			? UIColor(red: 0x14 / 255, green: 0x14 / 255, blue: 0x16 / 255, alpha: 1) : .systemBackground
	}

	/// The person at its top, as the settings' list shows them, none where it has none.
	var person: String? {
		given.sections.lazy.flatMap(\.rows).first { $0.kind == .profile }.map(Self.who)
	}

	/// Who a person's row or head says, its name and its address.
	private static func who(_ row: Screens.Row) -> String {
		row.title + "\u{1F}" + (row.subtitle ?? "")
	}

	/// Shows chosen the row whose id is the screen's beside it, the rest not.
	private func choose() {
		guard isViewLoaded, let list else { return }
		let key = sidebar ? rows.keys.first { Screens.Place($0).row == beside } : nil
		let path = key.flatMap { source.indexPath(for: $0) }
		for chosen in list.indexPathsForSelectedItems ?? [] where chosen != path {
			list.deselectItem(at: chosen, animated: false)
		}
		if let path { list.selectItem(at: path, animated: false, scrollPosition: []) }
	}

	init(screen: Screens.Screen, screens: Screens, close: (() -> Void)? = nil) {
		self.screen = screen
		self.given = screen
		self.screens = screens
		self.close = close
		super.init(nibName: nil, bundle: nil)
		title(screen)
	}

	/// The height the sheet stands at to hold the bar and every row, no taller than it may be.
	func fittedHeight(within most: CGFloat) -> CGFloat {
		guard isViewLoaded else { return most / 2 }
		list.layoutIfNeeded()
		let rows = list.collectionViewLayout.collectionViewContentSize.height
		return min(most, rows + list.adjustedContentInset.top + 12)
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
		fitSheet()
	}

	/// A sheet as tall as its rows again, as a row or a refusal coming or going changes them.
	private func fitSheet() {
		guard sheeted, isViewLoaded, let sheet = navigationController?.sheetPresentationController
		else { return }
		list.layoutIfNeeded()
		let height = list.collectionViewLayout.collectionViewContentSize.height
		guard abs(height - fitted) > 0.5 else { return }
		fitted = height
		sheet.animateChanges { sheet.invalidateDetents() }
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

	override func viewDidLoad() {
		super.viewDidLoad()
		view.backgroundColor = ground
		list = UICollectionView(frame: view.bounds, collectionViewLayout: layout())
		list.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		list.backgroundColor = ground
		list.delegate = self
		view.addSubview(list)
		source = makeSource()
		draw(animated: false)
		pullable()
		// The tiles are drawn in the appearance's own colors, again as it changes.
		registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (self: Self, _) in
			self.draw(animated: false, again: true)
		}
	}

	/// The screen as the page sends it again, its changed rows drawn anew in place.
	func show(_ screen: Screens.Screen) {
		// The same screen sent again only chooses its row once more, as a page whose row led nowhere.
		guard screen != given else { return choose() }
		// A screen whose rows stand as they were, its refresh or its button's spinner alone changed,
		// leaves its rows undrawn, so a list being pulled or a save turning never shudders.
		let rowsKept =
			screen.sections == given.sections && screen.title == given.title
			&& screen.heading == given.heading
		given = screen
		self.screen = Self.trimmed(screen, listing: listing)
		title(self.screen)
		if isViewLoaded {
			if !rowsKept {
				draw(animated: true, again: true)
				revealTitle()
			}
			pullable()
		}
	}

	/// The system's pull to read again where the screen is refreshable, its spinner let go once the
	/// page says it is done.
	private func pullable() {
		guard screen.refreshable == true else {
			list.refreshControl = nil
			return
		}
		let control = list.refreshControl ?? UIRefreshControl()
		if list.refreshControl == nil {
			let id = screen.id
			control.addAction(
				UIAction { [weak self] _ in self?.screens?.send(.refresh(screen: id)) }, for: .valueChanged)
			list.refreshControl = control
		}
		ending = screen.refreshing != true && control.isRefreshing
		endRefresh()
	}

	/// Whether the page is done reading again while the spinner still turns.
	private var ending = false
	/// When the person let go of the list, the spinner turning on a moment after it.
	private var released = Date.distantPast
	/// How long the spinner turns once let go, so a reading done at once still shows it settle.
	private static let settling: TimeInterval = 0.6

	/// Lets the spinner go once the page is done, never while the person still holds the list, and
	/// a moment after they let go, the list then sliding back as the system's own does.
	private func endRefresh() {
		guard ending, let control = list.refreshControl, control.isRefreshing else {
			ending = false
			return
		}
		guard !list.isDragging else { return }
		let rest = max(0, Self.settling - Date().timeIntervalSince(released))
		DispatchQueue.main.asyncAfter(deadline: .now() + rest) { [weak self] in
			guard let self, self.ending, !self.list.isDragging else { return }
			self.ending = false
			control.endRefreshing()
		}
	}

	func scrollViewDidEndDragging(_ scrollView: UIScrollView, willDecelerate decelerate: Bool) {
		released = Date()
		endRefresh()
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
		switches = switches.filter { rows[$0.key] != nil }
		let changed = rows.filter { again || before[$0.key] != $0.value }.map(\.key)
		snapshot.reconfigureItems(changed.filter { snapshot.itemIdentifiers.contains($0) })
		// Only rows coming or going move, a check or a value changing in place at once.
		let moved = snapshot.itemIdentifiers != source.snapshot().itemIdentifiers
		// Rows applied stand at their heights only after, which the sheet is fitted to then.
		source.apply(snapshot, animatingDifferences: animated && moved) { [weak self] in
			self?.fitSheet()
			self?.choose()
		}
		if again { rewordSections() }
	}

	/// Each section with the system's grouped header and footer where it has them.
	private func layout() -> UICollectionViewCompositionalLayout {
		UICollectionViewCompositionalLayout { [weak self] index, environment in
			// The list beside a screen in the system's sidebar, its chosen row the system's own.
			let sidebar = self?.sidebar ?? false
			var configuration = UICollectionLayoutListConfiguration(
				appearance: sidebar ? .sidebar : .insetGrouped)
			// The sidebar's own ground, as its appearance otherwise draws the system's over the view's.
			if sidebar { configuration.backgroundColor = Self.sidebarGround }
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
				text: row.value ?? "", placeholder: row.title, typing: row.typing,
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
			let dark = traitCollection.userInterfaceStyle == .dark
			let icon = (dark ? section?.iconDark : nil) ?? section?.icon
			if let image = icon.flatMap({ screens?.drawing($0) }) {
				content.image = image
				content.imageProperties.maximumSize = CGSize(width: 18, height: 18)
				content.imageProperties.reservedLayoutSize = CGSize(width: 18, height: 18)
				content.imageToTextPadding = 6
			}
			view.contentConfiguration = content
			return
		}
		var content = UIListContentConfiguration.footer()
		content.text = section?.problem ?? section?.footer
		if section?.problem != nil { content.textProperties.color = .systemRed }
		if section?.align == "center" { content.textProperties.alignment = .center }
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
		Self.alignSeparator(of: cell, to: nil)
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
			// With an icon it leads with its picture and its words beside it, as a choice of ways in,
			// else its words in the middle where it stands alone in its section and leading among rows.
			var content = row.subtitle == nil ? UIListContentConfiguration.cell() : .subtitleCell()
			content.text = row.title
			content.textProperties.color =
				row.destructive ? .systemRed : row.muted ? .secondaryLabel : .tintColor
			let picture = row.tint == nil ? drawing(row) : nil
			content.image = picture ?? tile(row)
			if content.image == nil {
				let section = screen.sections.first { $0.id == Screens.Place(key).section }
				if section?.rows.count == 1 { content.textProperties.alignment = .center }
			} else {
				content.secondaryText = row.subtitle
				content.secondaryTextProperties.color = .secondaryLabel
				content.imageProperties.maximumSize = CGSize(width: 28, height: 28)
				content.imageProperties.reservedLayoutSize = CGSize(width: 28, height: 28)
				content.imageToTextPadding = 14
				content.directionalLayoutMargins.top = row.subtitle == nil ? 12 : 10
				content.directionalLayoutMargins.bottom = row.subtitle == nil ? 12 : 10
			}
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
				// A bar's row says its value over the bar, never at the edge as well.
				if let value = row.value, row.progress == nil {
					trailing.append(.label(text: value, options: .init(tintColor: .secondaryLabel)))
				}
			} else if let mark, let value = row.value {
				content.secondaryAttributedText = Self.marked(
					value, mark, font: content.secondaryTextProperties.font)
			} else {
				content.secondaryText = row.value
			}
			// A plain value stands beside its title on one line, cut in its middle where it is too long,
			// its whole held for the copy a long press makes.
			let plain = row.kind == .value && row.subtitle == nil && content.image == nil && mark == nil
			if plain, let value = row.value {
				Self.alignSeparator(of: cell, to: Inset.side)
				cell.contentConfiguration = Value(title: row.title, value: value)
				cell.accessories = []
				return
			}
			// A bar's row saying a value leads on by its own chevron at its second line's end, so the
			// value stands at the edge, as one saying none keeps the list's own in the middle.
			let leads = row.progress != nil && row.value != nil && row.kind == .link && !sidebar
			cell.contentConfiguration =
				row.progress.map {
					Meter(
						title: row.title, subtitle: row.subtitle, value: row.value, progress: Float($0),
						late: row.late, leads: leads)
				} ?? content
			if row.kind == .value {
				cell.accessories = trailing
			} else if row.kind == .choice {
				cell.accessories = trailing + (row.on ? [.checkmark()] : [])
			} else if row.kind == .toggle {
				let toggle = switches[key] ?? makeSwitch(at: key)
				if toggle.isOn != row.on { toggle.setOn(row.on, animated: true) }
				// Set again only where it stands elsewhere, as setting it ends its slide.
				if !toggle.isDescendant(of: cell) {
					let accessory = UICellAccessory.CustomViewConfiguration(
						customView: toggle, placement: .trailing())
					cell.accessories = [.customView(configuration: accessory)]
				}
			} else if row.action != nil {
				cell.accessories = trailing + [button(row, at: key)]
			} else {
				// As the list beside a screen, a row leads on with no chevron.
				cell.accessories = trailing + (sidebar || leads ? [] : [.disclosureIndicator()])
			}
		}
	}

	/// A toggle row's switch, telling the page each turn the person gives it.
	private func makeSwitch(at key: String) -> UISwitch {
		let toggle = UISwitch()
		let screen = screen.id
		toggle.addAction(
			UIAction { [weak self, weak toggle] _ in
				self?.screens?.send(.toggle(screen: screen, row: .init(key), on: toggle?.isOn ?? false))
			}, for: .valueChanged)
		switches[key] = toggle
		return toggle
	}

	/// The row's own button at its trailing edge, a capsule of the tint or of red where it is
	/// destructive, asked once more where the row has `confirm`.
	private func button(_ row: Screens.Row, at key: String) -> UICellAccessory {
		var look = UIButton.Configuration.tinted()
		look.title = row.action
		look.cornerStyle = .capsule
		look.buttonSize = .small
		if row.destructive {
			look.baseForegroundColor = .systemRed
			look.baseBackgroundColor = .systemRed
		}
		let button = UIButton(configuration: look)
		button.addAction(
			UIAction { [weak self, weak button] _ in self?.press(row, at: key, from: button) },
			for: .touchUpInside)
		let accessory = UICellAccessory.CustomViewConfiguration(
			customView: button, placement: .trailing())
		return .customView(configuration: accessory)
	}

	/// The row's drawing for this appearance, its dark one where the appearance is dark.
	private func drawing(_ row: Screens.Row) -> UIImage? {
		let dark = traitCollection.userInterfaceStyle == .dark
		return ((dark ? row.iconDark : nil) ?? row.icon).flatMap { screens?.drawing($0) }
	}

	/// The cell's separator from `inset` past its leading edge, as a custom row's words stand, or
	/// the list's own where none is given.
	private static func alignSeparator(of cell: UICollectionViewListCell, to inset: CGFloat?) {
		let name = "separator-inset"
		var held = cell.constraints.first { $0.identifier == name }
		if held == nil, inset != nil {
			held = cell.separatorLayoutGuide.leadingAnchor.constraint(
				equalTo: cell.contentView.leadingAnchor)
			held?.identifier = name
		}
		held?.constant = inset ?? 0
		held?.isActive = inset != nil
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
		// The list beside a screen keeps the row pressed chosen, as the screen it opens follows.
		if !sidebar { collectionView.deselectItem(at: path, animated: true) }
		guard let key = source.itemIdentifier(for: path), let row = rows[key], row.pressed
		else { return }
		press(row, at: key, from: collectionView.cellForItem(at: path))
	}

	/// Tells the page `row` was pressed, once confirmed in the system's sheet where it asks it.
	private func press(
		_ row: Screens.Row, at key: String, from source: UIPopoverPresentationControllerSourceItem?
	) {
		let screen = screen.id
		guard let confirm = row.confirm else {
			screens?.send(.select(screen: screen, row: .init(key)))
			return
		}
		ask(confirm, warning: row.warning, destructive: row.destructive, from: source) { [weak self] in
			self?.screens?.send(.select(screen: screen, row: .init(key)))
		}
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
		defer { closing(screen, animated: animated) }
		if let button = screen.button, button.busy == true {
			navigationItem.searchController?.isActive = false
			let spinner = UIActivityIndicatorView(style: .medium)
			spinner.startAnimating()
			navigationItem.setRightBarButtonItems([UIBarButtonItem(customView: spinner)], animated: false)
			navigationItem.searchController = nil
			return
		}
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
		search.delegate = self
		navigationItem.preferredSearchBarPlacement = .integratedButton
		// In the bar's trailing corner, as the shell's own bar of tabs would cover a toolbar's.
		navigationItem.searchBarPlacementAllowsToolbarIntegration = false
		navigationItem.hidesSearchBarWhenScrolling = false
		// The system's own search button stands in the corner alone; where the system stands its bars
		// upright, one of the screen's own, set to stand there under the way back, opens the same
		// search, which the bar holds only while it stands open.
		if uprightBars {
			if !search.isActive { navigationItem.searchController = nil }
			let item = UIBarButtonItem(
				systemItem: .search,
				primaryAction: UIAction { [weak self, weak search] _ in
					guard let self, let search else { return }
					navigationItem.searchController = search
					DispatchQueue.main.async { search.isActive = true }
				})
			navigationItem.setRightBarButtonItems([Self.upright(item)], animated: animated)
			return
		}
		navigationItem.searchController = search
		navigationItem.setRightBarButtonItems(
			[navigationItem.searchBarPlacementBarButtonItem], animated: animated)
	}

	/// Whether the system stands this screen's bars upright, as iPhone Duo does.
	private var uprightBars: Bool {
		guard #available(iOS 27.1, *) else { return false }
		return traitCollection.verticalBarEdge != .unspecified
	}

	/// A search put away where the bars stand upright leaves the bar, its own button opening it.
	func didDismissSearchController(_ search: UISearchController) {
		if uprightBars { navigationItem.searchController = nil }
	}

	/// An icon of the bar's trailing corner, set to stand in the upright bar where the system shows
	/// one, under the way back, as iPhone Duo does, and in the corner everywhere else.
	private static func upright(_ item: UIBarButtonItem) -> UIBarButtonItem {
		if #available(iOS 27.1, *) { item.axisBehavior = .verticalPreferred }
		return item
	}

	/// A sheet's way out, its close in the trailing corner as the system's own asking sheets place
	/// it, or its cancel at the leading edge where the screen's button takes that corner.
	private func closing(_ screen: Screens.Screen, animated: Bool) {
		guard let close else { return }
		let item = UIBarButtonItem(
			systemItem: screen.button == nil ? .close : .cancel,
			primaryAction: UIAction { _ in close() })
		if screen.button == nil {
			navigationItem.setLeftBarButton(nil, animated: animated)
			navigationItem.setRightBarButtonItems([Self.upright(item)], animated: animated)
		} else {
			navigationItem.setLeftBarButton(item, animated: animated)
		}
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
