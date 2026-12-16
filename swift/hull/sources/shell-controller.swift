import AuthenticationServices
import SafariServices
import UIKit
import WebKit

/// A full screen WebView with the glass chrome floating above it, the one view an app shows.
public final class ShellController: UIViewController, WKNavigationDelegate, WKUIDelegate,
	UITabBarDelegate
{
	private let configuration: Configuration
	private let chrome = Chrome()
	private let controls = Controls()
	private let screens = Screens()
	private let connection = Connection()
	private lazy var bridge = Bridge(
		chrome: chrome, controls: controls, screens: screens, configuration: configuration)
	private lazy var webView = makeWebView()
	private lazy var action = ActionButton(chrome: chrome)
	/// The system's own bar of tabs, as the page's chrome names them, hidden while it names none.
	private let tabBar = UITabBar()
	/// The action's foot, on the bar of tabs while it stands and on the safe area while it does not.
	private var actionOverBar: NSLayoutConstraint?
	private var actionOverSafeArea: NSLayoutConstraint?
	private let status = StatusPill()
	private var fallback: FallbackView?
	private var sent: Bridge.Insets?
	/// Whether a page has been drawn, after which a failed load leaves it standing as Safari does.
	private var shown = false
	/// Whether the first page has been asked for, once the view first stands in its window.
	private var began = false
	/// The sign-in standing in the system's sheet, if one is.
	private var signing: ASWebAuthenticationSession?

	public init(configuration: Configuration) {
		let environment = ProcessInfo.processInfo.environment
		if let value = environment["SHELL_URL"], let url = URL(string: value) {
			self.configuration = configuration.starting(at: url)
		} else {
			self.configuration = configuration
		}
		super.init(nibName: nil, bundle: nil)
	}

	required init?(coder: NSCoder) {
		fatalError("ShellController is made in code")
	}

	public override func viewDidLoad() {
		super.viewDidLoad()
		view.backgroundColor = .systemBackground

		webView.translatesAutoresizingMaskIntoConstraints = false
		view.addSubview(webView)
		NSLayoutConstraint.activate([
			webView.topAnchor.constraint(equalTo: view.topAnchor),
			webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
			webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
			webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
		])

		// The screens the page describes stand over its WebView and under the chrome.
		let held = screens.container
		addChild(held)
		held.view.translatesAutoresizingMaskIntoConstraints = false
		view.addSubview(held.view)
		NSLayoutConstraint.activate([
			held.view.topAnchor.constraint(equalTo: view.topAnchor),
			held.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
			held.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
			held.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
		])
		held.didMove(toParent: self)
		screens.send = { [weak bridge] event in bridge?.emit(event) }

		tabBar.translatesAutoresizingMaskIntoConstraints = false
		tabBar.delegate = self
		tabBar.isHidden = true
		view.addSubview(tabBar)
		NSLayoutConstraint.activate([
			tabBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
			tabBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
			tabBar.bottomAnchor.constraint(equalTo: view.bottomAnchor),
		])

		view.addSubview(action)
		action.centerXAnchor.constraint(equalTo: view.centerXAnchor).isActive = true
		actionOverBar = action.bottomAnchor.constraint(equalTo: tabBar.topAnchor, constant: -8)
		actionOverSafeArea = action.bottomAnchor.constraint(
			equalTo: view.safeAreaLayoutGuide.bottomAnchor)
		actionOverSafeArea?.isActive = true
		view.addSubview(status)
		NSLayoutConstraint.activate([
			status.centerXAnchor.constraint(equalTo: view.centerXAnchor),
			status.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
		])

		let edge = UIScrollEdgeElementContainerInteraction()
		edge.scrollView = webView.scrollView
		edge.edge = .bottom
		tabBar.addInteraction(edge)
		chrome.changed = { [weak self] in self?.chromeChanged() }

		bridge.webView = webView
		chrome.send = { [weak bridge] event in bridge?.emit(event) }
		controls.host = webView.scrollView
		controls.send = { [weak bridge] id, link in bridge?.press(id, link: link) }
		bridge.open = { [weak self] url in self?.show(url) }
		bridge.authenticate = { [weak self] url, scheme in
			guard let self else { throw CancellationError() }
			return try await self.authenticate(at: url, scheme: scheme)
		}
		bridge.alert = { [weak self] title, message in await self?.alert(title, message) }
		connection.changed = { [weak self] online in
			self?.showStatus()
			if online { self?.recover() }
		}
	}

	/// Loads once the view stands in its window, so the page's first paint already has its safe
	/// area, as pages built into the app paint before a window would give it.
	public override func viewIsAppearing(_ animated: Bool) {
		super.viewIsAppearing(animated)
		guard !began else { return }
		began = true
		keepSafeArea()
		load()
	}

	public override func viewSafeAreaInsetsDidChange() {
		super.viewSafeAreaInsetsDidChange()
		guard began else { return }
		keepSafeArea()
		webView.evaluateJavaScript(Self.safeArea(view.safeAreaInsets))
	}

	/// The screen's safe area as `--shell-safe-top` and its sides on the page's root, set before the
	/// page's own scripts, as WebKit gives `env(safe-area-inset-*)` only after a first paint.
	private static func safeArea(_ insets: UIEdgeInsets) -> String {
		let sides = [
			"top": insets.top, "right": insets.right, "bottom": insets.bottom, "left": insets.left,
		]
		return sides.map { side, length in
			"document.documentElement.style.setProperty('--shell-safe-\(side)', '\(length)px');"
		}.joined()
	}

	/// Sets the safe area on every page as it begins, the one this shell's own script holds.
	private func keepSafeArea() {
		let contents = webView.configuration.userContentController
		contents.removeAllUserScripts()
		contents.addUserScript(
			WKUserScript(
				source: Self.safeArea(view.safeAreaInsets), injectionTime: .atDocumentStart,
				forMainFrameOnly: true))
	}

	public override func viewDidLayoutSubviews() {
		super.viewDidLayoutSubviews()
		// The screens' lists end clear of the bar of tabs, scrolling under its glass as the system's.
		let bar =
			tabBar.isHidden ? 0 : view.bounds.maxY - tabBar.frame.minY - view.safeAreaInsets.bottom
		let inset = UIEdgeInsets(top: 0, left: 0, bottom: max(bar, 0), right: 0)
		if screens.container.additionalSafeAreaInsets != inset {
			screens.container.additionalSafeAreaInsets = inset
		}
		pushInsets()
	}

	public func webView(
		_ webView: WKWebView, decidePolicyFor action: WKNavigationAction
	) async -> WKNavigationActionPolicy {
		guard let url = action.request.url, let scheme = url.scheme else { return .allow }
		if ["about", "blob", "data"].contains(scheme) { return .allow }
		// A tapped link leaving the app's hosts goes to the browser, and a redirect stays.
		let web = ["http", "https", Pages.scheme].contains(scheme)
		if !web || (action.navigationType == .linkActivated && !configuration.keeps(url)) {
			await UIApplication.shared.open(url)
			return .cancel
		}
		return .allow
	}

	public func webView(
		_ webView: WKWebView, createWebViewWith _: WKWebViewConfiguration,
		for action: WKNavigationAction, windowFeatures: WKWindowFeatures
	) -> WKWebView? {
		guard let url = action.request.url else { return nil }
		if configuration.keeps(url) {
			webView.load(action.request)
		} else {
			UIApplication.shared.open(url)
		}
		return nil
	}

	public func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
		shown = true
		// The page navigated from leaves its controls and screens behind, the new one sending its own.
		controls.clear()
		screens.clear()
		fallback?.removeFromSuperview()
		fallback = nil
	}

	public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		sent = nil
		pushInsets()
	}

	public func webView(
		_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
		withError error: any Error
	) {
		failed(error)
	}

	public func webView(
		_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: any Error
	) {
		failed(error)
	}

	/// iOS ends a page's process in the background under memory pressure, leaving it blank.
	public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
		shown = false
		controls.clear()
		if webView.url == nil { load() } else { webView.reload() }
	}

	/// A web page over the app in Safari's own sheet, and any other scheme in the app it names.
	private func show(_ url: URL) {
		guard ["http", "https"].contains(url.scheme) else {
			UIApplication.shared.open(url)
			return
		}
		present(SFSafariViewController(url: url), animated: true)
	}

	/// A sign-in in the system's own sheet, sharing Safari's cookies so a provider signed in there
	/// is passed at once, ending where it leads to `scheme`, the address it led to its answer.
	private func authenticate(at url: URL, scheme: String) async throws -> URL {
		try await withCheckedThrowingContinuation { continuation in
			let session = ASWebAuthenticationSession(url: url, callback: .customScheme(scheme)) {
				answer, error in
				self.signing = nil
				if let answer {
					continuation.resume(returning: answer)
				} else {
					continuation.resume(throwing: error ?? CancellationError())
				}
			}
			session.presentationContextProvider = self
			session.prefersEphemeralWebBrowserSession = false
			// Held while it stands, as the system lets a session nothing holds go.
			signing = session
			if !session.start() { continuation.resume(throwing: CancellationError()) }
		}
	}

	/// The system's alert over whatever stands on top, with one button that dismisses it.
	private func alert(_ title: String, _ message: String?) async {
		// A sheet still leaving, the sign-in's as it closes, would take the alert down with it.
		for _ in 0..<40 where presentedViewController != nil {
			try? await Task.sleep(for: .milliseconds(50))
		}
		await withCheckedContinuation { continuation in
			let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
			alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in continuation.resume() })
			var top: UIViewController = self
			while let shown = top.presentedViewController { top = shown }
			top.present(alert, animated: true)
		}
	}

	private func load() {
		webView.load(URLRequest(url: configuration.start))
	}

	/// Loads again once the network returns, where nothing could be drawn without it.
	private func recover() {
		if fallback != nil { load() }
	}

	private func failed(_ error: any Error) {
		let error = error as NSError
		let cancelled = error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled
		// WebKit's code for a load the navigation policy took over, as a link sent to the browser.
		let interrupted = error.domain == "WebKitErrorDomain" && error.code == 102
		guard !cancelled, !interrupted, !shown, fallback == nil else { return }
		let standing = FallbackView(
			host: configuration.start.host() ?? "the app", detail: detail(error)
		) { [weak self] in self?.load() }
		standing.frame = view.bounds
		standing.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		view.insertSubview(standing, aboveSubview: webView)
		fallback = standing
	}

	/// A failed load's domain, code and words, for a development build to show and print.
	private func detail(_ error: NSError) -> String? {
		#if DEBUG
			let said = "\(error.domain) \(error.code): \(error.localizedDescription)"
			print("shell: the page could not load, \(said)")
			return said
		#else
			return nil
		#endif
	}

	/// The chrome as it now stands, its bar of tabs, its action, its status and the chosen tab's
	/// screens, shown the moment a tab is chosen rather than once the page follows.
	private func chromeChanged() {
		drawTabs()
		action.update()
		showStatus()
		screens.select(tab: chrome.selected)
		view.setNeedsLayout()
	}

	private func showStatus() {
		status.update(online: connection.online, outdated: chrome.outdated)
	}

	/// The system's bar as the page's chrome names its tabs, kept as it is where they are the same.
	private func drawTabs() {
		let named = chrome.tabs
		let shown = tabBar.items ?? []
		let same =
			shown.count == named.count
			&& zip(shown, named).allSatisfy { item, tab in
				item.title == tab.title && item.accessibilityIdentifier == tab.id + (tab.icon ?? "")
			}
		if !same {
			let items = named.map { tab in
				let image =
					tab.icon.flatMap(chrome.drawing) ?? tab.symbol.flatMap(UIImage.init(systemName:))
				let item = UITabBarItem(title: tab.title, image: image, selectedImage: nil)
				item.accessibilityIdentifier = tab.id + (tab.icon ?? "")
				return item
			}
			tabBar.setItems(items, animated: false)
		}
		let selected = named.firstIndex { $0.id == chrome.selected }
		tabBar.selectedItem = selected.flatMap { tabBar.items?[$0] }
		let standing = !named.isEmpty
		tabBar.isHidden = !standing
		actionOverSafeArea?.isActive = !standing
		actionOverBar?.isActive = standing
		view.setNeedsLayout()
	}

	public func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
		guard let at = tabBar.items?.firstIndex(of: item), chrome.tabs.indices.contains(at) else {
			return
		}
		chrome.select(chrome.tabs[at].id)
	}

	/// Tells the page how much of it the chrome covers, so its content pads clear of the glass.
	private func pushInsets() {
		// How much the chrome covers, from the bar of tabs or the action, whichever stands higher.
		let covered = [
			tabBar.isHidden ? nil : tabBar.frame.minY,
			action.isHidden ? nil : action.frame.minY,
		].compactMap { $0 }.min()
		let bottom = covered.map { view.bounds.maxY - $0 } ?? view.safeAreaInsets.bottom
		let insets = Bridge.Insets(top: view.safeAreaInsets.top, bottom: bottom)
		guard insets != sent else { return }
		sent = insets
		bridge.emit(insets)
	}

	private func makeWebView() -> WKWebView {
		let setup = WKWebViewConfiguration()
		setup.applicationNameForUserAgent = [setup.applicationNameForUserAgent, configuration.agent]
			.compactMap { $0 }.joined(separator: " ")
		setup.userContentController.addScriptMessageHandler(
			bridge, contentWorld: .page, name: Bridge.name)
		if let pages = configuration.pages {
			let handler = Pages(directory: pages, forwarding: configuration.forwarding)
			setup.setURLSchemeHandler(handler, forURLScheme: Pages.scheme)
		}
		let webView = WKWebView(frame: .zero, configuration: setup)
		#if DEBUG
			webView.isInspectable = true
		#endif
		webView.isOpaque = false
		webView.backgroundColor = .systemBackground
		webView.allowsBackForwardNavigationGestures = true
		webView.scrollView.contentInsetAdjustmentBehavior = .never
		webView.navigationDelegate = self
		webView.uiDelegate = self
		return webView
	}
}

extension ShellController: ASWebAuthenticationPresentationContextProviding {
	/// The window the sign-in's sheet rises over, the shell's own.
	public nonisolated func presentationAnchor(for session: ASWebAuthenticationSession)
		-> ASPresentationAnchor
	{
		// A sign-in begins only from a page on screen, so the shell's window is there.
		MainActor.assumeIsolated { view.window! }
	}
}
