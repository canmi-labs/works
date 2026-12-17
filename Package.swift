// swift-tools-version: 6.2
// Every Swift package here, read from the root as SwiftPM reads a repository, spec/repository.md.
import PackageDescription

let package = Package(
	name: "works",
	platforms: [.iOS(.v26)],
	products: [
		.library(name: "Hull", targets: ["Hull"])
	],
	dependencies: [
		// A device's model named from its hardware identifier, as iPhone 17 Pro.
		.package(url: "https://github.com/devicekit/DeviceKit.git", from: "5.10.0")
	],
	targets: [
		.target(
			name: "Hull", dependencies: [.product(name: "DeviceKit", package: "DeviceKit")],
			path: "swift/hull/sources")
	]
)
