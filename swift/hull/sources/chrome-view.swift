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
						Image(systemName: tab.symbol).font(.system(size: 19, weight: .semibold))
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

	private func button(_ action: Chrome.Action) -> some View {
		Button {
			chrome.perform(action.id)
		} label: {
			Image(systemName: action.symbol)
				.font(.system(size: 21, weight: .semibold))
				.frame(width: 62, height: 62)
				.contentShape(.circle)
		}
		.buttonStyle(.plain)
		.glassEffect(.regular.interactive(), in: .circle)
	}
}
