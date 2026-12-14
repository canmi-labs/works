import SwiftUI

/// The glass pill at the top, saying the device is offline or the app is older than the server.
struct StatusView: View {
	let connection: Connection
	let chrome: Chrome

	var body: some View {
		ZStack {
			if !connection.online {
				pill("Offline", symbol: "wifi.slash")
			} else if chrome.outdated {
				pill("Update this app to keep going", symbol: "arrow.down.app")
			}
		}
		.animation(.bouncy, value: connection.online)
		.animation(.bouncy, value: chrome.outdated)
	}

	private func pill(_ title: String, symbol: String) -> some View {
		Label(title, systemImage: symbol)
			.font(.system(size: 14, weight: .semibold))
			.padding(.horizontal, 16)
			.padding(.vertical, 10)
			.glassEffect(.regular, in: .capsule)
			.transition(.move(edge: .top).combined(with: .opacity))
	}
}

/// What stands in for the page when it could not be loaded at all.
struct FallbackView: View {
	let host: String
	/// What failed, as WebKit said it, shown in a development build alone.
	let detail: String?
	let retry: () -> Void

	var body: some View {
		VStack(spacing: 16) {
			Image(systemName: "wifi.exclamationmark")
				.font(.system(size: 44, weight: .medium))
				.foregroundStyle(.secondary)
			Text("Can't reach \(host)")
				.font(.system(size: 20, weight: .semibold))
			Text("The page opens as soon as the network returns.")
				.font(.system(size: 15))
				.foregroundStyle(.secondary)
				.multilineTextAlignment(.center)
			if let detail {
				Text(detail)
					.font(.system(size: 12, design: .monospaced))
					.foregroundStyle(.tertiary)
					.multilineTextAlignment(.center)
			}
			Button("Try again", action: retry)
				.buttonStyle(.glass)
				.padding(.top, 8)
		}
		.padding(32)
		.frame(maxWidth: .infinity, maxHeight: .infinity)
		.background(Color(uiColor: .systemBackground))
	}
}
