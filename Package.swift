// swift-tools-version: 6.2
// Every Swift package here, read from the root as SwiftPM reads a repository, spec/repository.md.
import PackageDescription

let package = Package(
	name: "works",
	platforms: [.iOS(.v26)],
	products: [
		.library(name: "Hull", targets: ["Hull"])
	],
	targets: [
		.target(name: "Hull", path: "swift/hull/sources")
	]
)
