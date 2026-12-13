import SwiftUI

/// The glass pill at the top that says the device is offline, and nothing while it is online.
struct OfflineView: View {
	let connection: Connection

	var body: some View {
		ZStack {
			if !connection.online {
				Label("Offline", systemImage: "wifi.slash")
					.font(.system(size: 14, weight: .semibold))
					.padding(.horizontal, 16)
					.padding(.vertical, 10)
					.glassEffect(.regular, in: .capsule)
					.transition(.move(edge: .top).combined(with: .opacity))
			}
		}
		.animation(.bouncy, value: connection.online)
	}
}

/// What stands in for the page when it could not be loaded at all.
struct FallbackView: View {
	let host: String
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
			Button("Try again", action: retry)
				.buttonStyle(.glass)
				.padding(.top, 8)
		}
		.padding(32)
		.frame(maxWidth: .infinity, maxHeight: .infinity)
		.background(Color(uiColor: .systemBackground))
	}
}
