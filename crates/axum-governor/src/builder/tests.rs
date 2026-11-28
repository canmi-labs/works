use std::time::Duration;

use http::Method;
use ipnet::IpNet;

use super::*;
use crate::extractor::{Global, PeerIp, SmartIp};
use crate::{Quota, nz};

fn q1s() -> Quota {
	Quota::requests_per_second(nz!(10u32))
}

fn q1m() -> Quota {
	Quota::requests_per_minute(nz!(600u32))
}

fn q1h() -> Quota {
	Quota::requests_per_hour(nz!(20_000u32))
}

fn net(s: &str) -> IpNet {
	s.parse().unwrap()
}

// --- finish() error variants ---

#[test]
fn finish_no_extractor_returns_error() {
	let err = GovernorConfigBuilder::default().finish().unwrap_err();
	assert!(matches!(err, crate::ConfigError::NoExtractor));
}

#[test]
fn finish_empty_chain_returns_error() {
	let err = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quotas("x", Global, [])
		.finish()
		.unwrap_err();
	assert!(matches!(err, crate::ConfigError::EmptyChain));
}

#[test]
fn finish_contradictory_whitelist_v4_and_v6_any() {
	let err = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.whitelist_ips([net("0.0.0.0/0"), net("::/0")])
		.finish()
		.unwrap_err();
	assert!(matches!(err, crate::ConfigError::ContradictoryWhitelist));
}

#[test]
fn finish_only_v4_any_whitelist_ok() {
	let result = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.whitelist_ips([net("0.0.0.0/0")])
		.finish();
	assert!(result.is_ok());
}

#[test]
fn finish_peer_ip_without_ack_returns_error() {
	let err = GovernorConfigBuilder::default()
		.with_extractor(PeerIp::default())
		.quota_default(q1s())
		.finish()
		.unwrap_err();
	assert!(matches!(err, crate::ConfigError::MissingConnectInfoAcknowledgement));
}

#[test]
fn finish_smart_ip_without_ack_returns_error() {
	let err = GovernorConfigBuilder::default()
		.with_extractor(SmartIp::new())
		.quota_default(q1s())
		.finish()
		.unwrap_err();
	assert!(matches!(err, crate::ConfigError::MissingConnectInfoAcknowledgement));
}

#[test]
fn finish_stacked_peer_ip_without_ack_returns_error() {
	// A stacked entry reads the peer as surely as the primary extractor does, so it is held to
	// the same acknowledgement rather than answering 500 on every request.
	let stacked = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quota_default(q1s())
		.stack("peer", PeerIp::default(), q1s())
		.finish()
		.unwrap_err();
	assert!(matches!(stacked, crate::ConfigError::MissingConnectInfoAcknowledgement));
	let windows = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quota_default(q1s())
		.quotas("peer", SmartIp::new(), [q1s()])
		.finish()
		.unwrap_err();
	assert!(matches!(windows, crate::ConfigError::MissingConnectInfoAcknowledgement));
}

// --- finish() success paths ---

#[test]
fn finish_global_with_quota_ok() {
	let result =
		GovernorConfigBuilder::default().with_extractor(Global).quota_default(q1s()).finish();
	assert!(result.is_ok());
}

#[test]
fn finish_peer_ip_with_ack_ok() {
	let result = GovernorConfigBuilder::default()
		.with_extractor(PeerIp::default())
		.expect_connect_info()
		.quota_default(q1s())
		.finish();
	assert!(result.is_ok());
}

#[test]
fn finish_global_no_quota_ok() {
	let result = GovernorConfigBuilder::default().with_extractor(Global).finish();
	assert!(result.is_ok());
}

// --- field storage ---

#[test]
fn quota_for_method_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quota_for(Method::GET, q1s())
		.quota_for(Method::POST, q1m())
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.quota_methods.len(), 2);
	assert_eq!(cfg.settings.quota_methods[0].0, Method::GET);
	assert_eq!(cfg.settings.quota_methods[1].0, Method::POST);
}

#[test]
fn stack_single_entry_added() {
	use crate::layer::GovernorLayer;
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.stack("peer", PeerIp::default(), q1s())
		.expect_connect_info()
		.finish()
		.unwrap();
	assert_eq!(cfg.stack.len(), 1);
	// Build the layer to get the finalized runners and verify name propagated.
	// The primary extractor is Global (K = ()), stack entries are type-erased.
	let layer: GovernorLayer<()> = GovernorLayer::new(cfg);
	assert_eq!(layer.shared.stack[0].name(), "peer");
}

#[test]
fn quotas_expands_to_three_stack_entries_with_labels() {
	use crate::layer::GovernorLayer;
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quotas("peer", PeerIp::default(), [q1s(), q1m(), q1h()])
		.expect_connect_info()
		.finish()
		.unwrap();
	assert_eq!(cfg.stack.len(), 3);
	let layer: GovernorLayer<()> = GovernorLayer::new(cfg);
	assert_eq!(layer.shared.stack[0].name(), "peer:1s");
	assert_eq!(layer.shared.stack[1].name(), "peer:1m");
	assert_eq!(layer.shared.stack[2].name(), "peer:1h");
}

#[test]
fn quotas_unknown_window_uses_index() {
	use crate::layer::GovernorLayer;
	// seconds_per_request(5) → burst=1, replenish=5s, window=5s — not 1/60/3600
	let odd = Quota::seconds_per_request(nz!(5u32));
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.quotas("x", Global, [odd])
		.finish()
		.unwrap();
	let layer: GovernorLayer<()> = GovernorLayer::new(cfg);
	assert_eq!(layer.shared.stack[0].name(), "x:0");
}

#[test]
fn whitelist_methods_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.whitelist_methods([Method::OPTIONS, Method::HEAD])
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.whitelist_methods, [Method::OPTIONS, Method::HEAD]);
}

#[test]
fn whitelist_paths_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.whitelist_paths(["/health", "/metrics"])
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.whitelist_paths, ["/health", "/metrics"]);
}

#[test]
fn whitelist_ips_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.whitelist_ips([net("127.0.0.0/8")])
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.whitelist_ips, [net("127.0.0.0/8")]);
}

#[test]
fn gc_interval_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.gc_interval(Duration::from_secs(30))
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.gc_interval, Some(Duration::from_secs(30)));
}

#[test]
fn gc_disable_stored() {
	let cfg = GovernorConfigBuilder::default().with_extractor(Global).gc_disable().finish().unwrap();
	assert!(cfg.settings.gc_disabled);
}

#[test]
fn max_keys_stored() {
	let cfg =
		GovernorConfigBuilder::default().with_extractor(Global).max_keys(50_000).finish().unwrap();
	assert_eq!(cfg.settings.max_keys, Some(50_000));
}

#[test]
fn body_preset_stored() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.body_preset(BodyPreset::Text)
		.finish()
		.unwrap();
	assert_eq!(cfg.settings.body_preset, BodyPreset::Text);
}

#[test]
fn error_handler_replaces_default() {
	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.error_handler(|_| http::Response::new(axum::body::Body::empty()))
		.finish()
		.unwrap();
	assert!(cfg.settings.error_handler.is_some());
}

#[test]
fn gc_interval_defaults_to_60s() {
	let cfg = GovernorConfigBuilder::default().with_extractor(Global).finish().unwrap();
	assert_eq!(cfg.settings.gc_interval, Some(Duration::from_secs(60)));
	assert!(!cfg.settings.gc_disabled);
}

#[test]
fn legacy_reset_epoch_defaults_false_and_round_trips() {
	let cfg = GovernorConfigBuilder::default().with_extractor(Global).finish().unwrap();
	assert!(!cfg.settings.legacy_reset_epoch);

	let cfg = GovernorConfigBuilder::default()
		.with_extractor(Global)
		.legacy_reset_epoch(true)
		.finish()
		.unwrap();
	assert!(cfg.settings.legacy_reset_epoch);
}

// --- KeyExtractor::requires_connect_info ---

#[test]
fn peer_ip_requires_connect_info() {
	assert!(PeerIp::default().requires_connect_info());
}

#[test]
fn smart_ip_requires_connect_info() {
	assert!(SmartIp::new().requires_connect_info());
}

#[test]
fn global_does_not_require_connect_info() {
	assert!(!Global.requires_connect_info());
}

#[test]
fn redact_keys_default_false_and_round_trips() {
	let cfg = GovernorConfigBuilder::default().with_extractor(Global).finish().unwrap();
	assert!(!cfg.settings.redact_keys);
	let cfg =
		GovernorConfigBuilder::default().with_extractor(Global).redact_keys(true).finish().unwrap();
	assert!(cfg.settings.redact_keys);
}
