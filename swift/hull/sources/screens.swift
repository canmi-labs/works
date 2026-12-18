import UIKit

/// Screens the page describes and UIKit draws as the system's own, grouped lists in a navigation
/// stack for each tab, the page sending a whole stack and the shell pushing and popping to it.
@MainActor
final class Screens: NSObject, UINavigationControllerDelegate,
	UIAdaptivePresentationControllerDelegate, UISplitViewControllerDelegate
{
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
		/// Whether it is pulled down to be read again, the page told and the system's spinner turning
		/// until it says `refreshing` no more.
		let refreshable: Bool?
		let refreshing: Bool?
		var sections: [Section]
	}

	struct Button: Decodable, Equatable {
		let title: String
		let enabled: Bool?
		/// The action the system's sheet asks before a press is sent, with words of its own above it.
		let confirm: String?
		let warning: String?
		/// Whether its act is under way, the system's spinner standing in its place, taking no press.
		let busy: Bool?
	}

	struct Section: Decodable, Equatable {
		let id: String
		let title: String?
		let footer: String?
		/// What went wrong, said in red where the footer would stand.
		let problem: String?
		/// `center` for a footer standing in the middle, as an app's version at the foot of its list.
		let align: String?
		/// The page's drawing before the title, as the service a group of rows belongs to, with the
		/// dark appearance's apart where it differs.
		let icon: String?
		let iconDark: String?
		var rows: [Row]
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
		/// A button's words in gray, as one whose act waits on something else, still pressed.
		let muted: Bool
		let on: Bool
		/// The words of the action the person confirms in the system's sheet before a press is sent.
		let confirm: String?
		/// What the sheet says above the action, where it asks more than the action's words.
		let warning: String?
		/// How a field takes words, `plain` for a handle typed as is, `code` for a one-time code's
		/// digits, else as a name is written.
		let typing: String?
		/// The action pressing a person's or a head's picture takes, said to VoiceOver, none where the
		/// picture is only shown.
		let pictureAction: String?
		/// The words of a button at its trailing edge, which a press of it sends in place of the row's,
		/// as Connect beside an account.
		let action: String?
		/// How much of a span is left, from 1 to 0, drawn as a bar under the row's words.
		let progress: Double?
		/// Whether the bar's span ran out before what it counts to was done, the bar in orange.
		let late: Bool

		enum CodingKeys: String, CodingKey {
			case id, kind, title, subtitle, value, icon, iconDark, tint, destructive, muted, on, confirm
			case warning, typing, pictureAction, action, progress, late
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
			muted = try container.decodeIfPresent(Bool.self, forKey: .muted) ?? false
			on = try container.decodeIfPresent(Bool.self, forKey: .on) ?? false
			confirm = try container.decodeIfPresent(String.self, forKey: .confirm)
			warning = try container.decodeIfPresent(String.self, forKey: .warning)
			typing = try container.decodeIfPresent(String.self, forKey: .typing)
			pictureAction = try container.decodeIfPresent(String.self, forKey: .pictureAction)
			action = try container.decodeIfPresent(String.self, forKey: .action)
			progress = try container.decodeIfPresent(Double.self, forKey: .progress)
			late = try container.decodeIfPresent(Bool.self, forKey: .late) ?? false
		}

		/// Whether a press of the whole row reaches the page, as a switch and a field take their own,
		/// a person's and a head's are shown with their picture alone pressed, and a value is read.
		/// One with a button of its own is pressed by it alone.
		var pressed: Bool { ![.toggle, .value, .hero, .field, .profile].contains(kind) && action == nil }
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
		/// The sheet's screen put away by the person, by its Cancel or by pulling it down.
		case dismiss(screen: String)
		/// The screen pulled down to be read again.
		case refresh(screen: String)
	}

	/// One stack, kept whole while its tab is not the one chosen, in the system's split: on a wide
	/// screen, as iPhone Duo unfolded, its first screen in the column at the leading edge and the
	/// rest beside it, and on a narrow one the whole stack in one column, the system moving between
	/// the two as the screen changes.
	@MainActor
	private final class Stack {
		let split = UISplitViewController(style: .doubleColumn)
		let primary = UINavigationController()
		let secondary = UINavigationController()
		let compact = UINavigationController()
		/// The ground beside the first screen while nothing past it is open.
		let blank = UIViewController()
		var controllers: [ScreenController] = []
		/// Whether its screens are being moved between its columns, which is no going back.
		var placing = false

		/// Whether `navigation` is one of this stack's.
		func holds(_ navigation: UINavigationController) -> Bool {
			navigation === primary || navigation === secondary || navigation === compact
		}
	}

	/// Where every stack stands, placed by the shell over its WebView, hidden while the tab chosen
	/// has none.
	let container = Holder()
	var send: (Event) -> Void = { _ in }
	/// Whether the page asks the screens move less, each pushed or popped at once.
	var reduceMotion = false
	/// Each tab's stack by the tab's id, a page under no tabs keeping its own under the empty one.
	private var stacks: [String: Stack] = [:]
	/// The tab chosen, whose stack is the one shown.
	private var tab: String?
	private var drawings: [String: UIImage] = [:]
	/// The screen standing in the system's sheet, none while the page asks none.
	private var sheet: (navigation: UINavigationController, controller: ScreenController)?

	override init() {
		super.init()
		container.view.isHidden = true
		container.laid = { [weak self] in self?.fit() }
	}

	/// Each split in one column while the screen stands taller than wide, as iPhone Duo held
	/// upright unfolded, its open screen filling it, and in two only on a screen wider than tall.
	private func fit() {
		let bounds = container.view.bounds
		let upright = bounds.height > bounds.width
		for held in stacks.values { Self.fit(held.split, upright: upright) }
	}

	private static func fit(_ split: UISplitViewController, upright: Bool) {
		let narrowed = split.traitOverrides.contains(UITraitHorizontalSizeClass.self)
		if upright, !narrowed {
			split.traitOverrides.horizontalSizeClass = .compact
		} else if !upright, narrowed {
			split.traitOverrides.remove(UITraitHorizontalSizeClass.self)
		}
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
		let animated =
			!reduceMotion && !held.controllers.isEmpty && held === shown && !container.view.isHidden
		// Only a screen come or gone moves the stack, as setting it again ends a push in flight.
		let moved =
			next.count != held.controllers.count || zip(next, held.controllers).contains { $0 !== $1 }
		// A screen leaving puts its search away first, as the navigation holds a searching one still.
		for gone in held.controllers.dropFirst(kept) { gone.endSearch() }
		held.controllers = next
		if moved { place(held, animated: animated) }
		arrange()
	}

	/// The stack's screens in its columns as the split stands, all in one where it is collapsed,
	/// else the first beside the rest, each screen moved out of the column it leaves first.
	private func place(_ held: Stack, animated: Bool) {
		held.placing = true
		defer { held.placing = false }
		let all = held.controllers
		// The first stands as the list where the split shows two columns, the screen beside it chosen,
		// and the rest leave out a head repeating the person the list shows.
		let split = !held.split.isCollapsed
		let person = split ? all.first?.person : nil
		for (at, controller) in all.enumerated() {
			let listing = at == 0 && split
			controller.sidebar = listing
			controller.beside = listing && all.count > 1 ? all[1].screen.id : nil
			controller.listing = at > 0 ? person : nil
		}
		if held.split.isCollapsed {
			if !held.primary.viewControllers.isEmpty { held.primary.setViewControllers([], animated: false) }
			if held.secondary.viewControllers != [held.blank] {
				held.secondary.setViewControllers([held.blank], animated: false)
			}
			if held.compact.viewControllers != all { held.compact.setViewControllers(all, animated: animated) }
			return
		}
		if !held.compact.viewControllers.isEmpty { held.compact.setViewControllers([], animated: false) }
		let root = Array(all.prefix(1))
		let rest: [UIViewController] = all.count > 1 ? Array(all.dropFirst()) : [held.blank]
		if held.primary.viewControllers != root { held.primary.setViewControllers(root, animated: false) }
		guard held.secondary.viewControllers != rest else { return }
		// Deeper under the same screen it pushes, and another chosen beside the list stands at once.
		let deeper = held.secondary.viewControllers.first === rest.first
		held.secondary.setViewControllers(rest, animated: animated && deeper)
	}

	func splitViewControllerDidCollapse(_ split: UISplitViewController) {
		guard let held = stacks.values.first(where: { $0.split === split }) else { return }
		place(held, animated: false)
	}

	func splitViewControllerDidExpand(_ split: UISplitViewController) {
		guard let held = stacks.values.first(where: { $0.split === split }) else { return }
		place(held, animated: false)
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

	/// The screen the page asks in the system's sheet, the one standing updated in place, another
	/// standing in its stead, none putting it away with nothing told.
	func present(_ screen: Screen?) {
		if let screen, let held = sheet, held.controller.screen.id == screen.id {
			held.controller.show(screen)
			return
		}
		putAway()
		guard let screen else { return }
		let id = screen.id
		let controller = ScreenController(
			screen: screen, screens: self,
			close: { [weak self] in
				self?.putAway()
				self?.send(.dismiss(screen: id))
			})
		let navigation = UINavigationController(rootViewController: controller)
		navigation.presentationController?.delegate = self
		// As tall as its rows, so it floats as the system's smaller sheets of glass do.
		navigation.sheetPresentationController?.detents = [
			.custom(identifier: .init("fitted")) { [weak controller] context in
				controller?.fittedHeight(within: context.maximumDetentValue)
			}
		]
		sheet = (navigation, controller)
		container.present(navigation, animated: true)
	}

	/// The sheet taken down by the page or by its Cancel, its own motion played.
	private func putAway() {
		guard let held = sheet else { return }
		sheet = nil
		held.navigation.dismiss(animated: true)
	}

	func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
		// Pulled down by the person, the page told as Cancel tells it.
		guard let held = sheet, held.navigation.presentationController === presentationController
		else { return }
		sheet = nil
		send(.dismiss(screen: held.controller.screen.id))
	}

	private func make(_ key: String) -> Stack {
		let held = Stack()
		for navigation in [held.primary, held.secondary, held.compact] {
			navigation.delegate = self
			navigation.navigationBar.prefersLargeTitles = true
		}
		held.blank.view.backgroundColor = .systemGroupedBackground
		held.secondary.setViewControllers([held.blank], animated: false)
		let split = held.split
		split.setViewController(held.primary, for: .primary)
		split.setViewController(held.secondary, for: .secondary)
		split.setViewController(held.compact, for: .compact)
		split.preferredDisplayMode = .oneBesideSecondary
		split.preferredSplitBehavior = .tile
		split.presentsWithGesture = false
		split.displayModeButtonVisibility = .never
		split.delegate = self
		let bounds = container.view.bounds
		Self.fit(split, upright: bounds.height > bounds.width)
		container.addChild(split)
		split.view.frame = container.view.bounds
		split.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		container.view.addSubview(split.view)
		split.didMove(toParent: container)
		stacks[key] = held
		return held
	}

	private func drop(_ key: String) {
		guard let held = stacks.removeValue(forKey: key) else { return }
		held.split.willMove(toParent: nil)
		held.split.view.removeFromSuperview()
		held.split.removeFromParent()
	}

	/// The chosen tab's stack alone in sight, the rest kept as they stand.
	private func arrange() {
		let shown = shown
		for held in stacks.values { held.split.view.isHidden = held !== shown }
		container.view.isHidden = shown == nil
	}

	func navigationController(
		_ navigationController: UINavigationController, didShow _: UIViewController, animated _: Bool
	) {
		// Gone back by the person rather than the page, which is told how deep it now is.
		guard let (key, held) = stacks.first(where: { $0.value.holds(navigationController) }),
			!held.placing, navigationController !== held.primary,
			(navigationController === held.compact) == held.split.isCollapsed
		else { return }
		let shown = navigationController.viewControllers.compactMap { $0 as? ScreenController }
		// Beside the list the column holds what stands past the first screen, which stays.
		let standing =
			navigationController === held.secondary ? Array(held.controllers.prefix(1)) + shown : shown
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

extension Array {
	/// The element at `index`, none past either end, as the screens and their lists read sections.
	subscript(safe index: Int) -> Element? {
		indices.contains(index) ? self[index] : nil
	}
}

/// The view controller the stacks stand in, telling as it lays them out, so each split is fitted
/// to the screen's shape.
final class Holder: UIViewController {
	var laid: () -> Void = {}

	override func viewWillLayoutSubviews() {
		super.viewWillLayoutSubviews()
		laid()
	}
}
