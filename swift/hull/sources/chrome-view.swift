import SwiftUI

/// The tab bar and the action button, one glass container so the two merge and part as one.
struct ChromeView: View {
	let chrome: Chrome
	@Namespace private var selection

	var body: some View {
		GlassEffectContainer(spacing: 16) {
			HStack(spacing: 12) {
				if !chrome.tabs.isEmpty {
					tabs
				}
				if let action = chrome.action {
					button(action)
				}
			}
		}
		.padding(.horizontal, 16)
		.animation(.bouncy, value: chrome.action)
	}

	private var tabs: some View {
		HStack(spacing: 0) {
			ForEach(chrome.tabs) { tab in
				let isSelected = tab.id == chrome.selected
				Button {
					withAnimation(.bouncy(duration: 0.35)) { chrome.select(tab.id) }
				} label: {
					VStack(spacing: 3) {
						glyph(icon: tab.icon, symbol: tab.symbol, size: 19)
						Text(tab.title).font(.system(size: 10, weight: .semibold))
					}
					.frame(width: 76, height: 54)
					.foregroundStyle(isSelected ? AnyShapeStyle(.tint) : AnyShapeStyle(.primary))
					.background {
						if isSelected {
							Capsule()
								.fill(.primary.opacity(0.1))
								.matchedGeometryEffect(id: "selected", in: selection)
						}
					}
					.contentShape(.capsule)
				}
				.buttonStyle(.plain)
			}
		}
		.padding(4)
		.glassEffect(.regular.interactive(), in: .capsule)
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
