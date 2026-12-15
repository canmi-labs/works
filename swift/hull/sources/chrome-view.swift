import SwiftUI

/// The action button in glass, standing over the system's own bar of tabs where one stands.
struct ChromeView: View {
	let chrome: Chrome

	var body: some View {
		Group {
			if let action = chrome.action {
				button(action)
			}
		}
		.padding(.horizontal, 16)
		.animation(.bouncy, value: chrome.action)
	}

	/// The page's own drawing where it gave one, at `size` points, else the system's symbol.
	@ViewBuilder
	private func glyph(icon: String?, symbol: String?, size: CGFloat) -> some View {
		if let icon, let image = chrome.drawing(icon) {
			Image(uiImage: image).resizable().scaledToFit().frame(width: size + 3, height: size + 3)
		} else if let symbol {
			Image(systemName: symbol).font(.system(size: size, weight: .semibold))
		}
	}

	private func button(_ action: Chrome.Action) -> some View {
		Button {
			chrome.perform(action.id)
		} label: {
			glyph(icon: action.icon, symbol: action.symbol, size: 21)
				.frame(width: 62, height: 62)
				.contentShape(.circle)
		}
		.buttonStyle(.plain)
		.glassEffect(.regular.interactive(), in: .circle)
	}
}
