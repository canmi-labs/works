#![doc = include_str!("../README.md")]
#![forbid(unsafe_code)]

pub mod boxed;
pub mod builder;
pub mod error;
pub mod extractor;
pub mod gc;
pub mod headers;
mod internal;
pub mod layer;
pub mod quota;
pub mod response;
pub mod service;
pub mod snapshot;

use internal::{glob, limiters, trace, tracker, util};

#[cfg(any(test, feature = "test-utils"))]
pub mod test_utils;

pub use crate::boxed::BoxedGovernorLayer;
pub use crate::builder::{GovernorConfig, GovernorConfigBuilder};
pub use crate::error::{ConfigError, ExtractionError, RejectionReason};
pub use crate::extractor::{
	AsyncKeyExtractor, Compound, Cookie, Extension, Global, Header, KeyExtractor, KeyOutcome, PeerIp,
	SmartIp,
};
pub use crate::layer::GovernorLayer;
pub use crate::quota::{Quota, nz};
pub use crate::response::{BodyPreset, ErrorHandler};
pub use crate::snapshot::{LimiterHandle, LimiterSnapshot};
pub use governor::clock::FakeRelativeClock as MockClock;

#[cfg(test)]
mod smoke {
	use super::{ConfigError, ExtractionError, RejectionReason};

	#[test]
	fn error_variants_are_nameable() {
		let _: ExtractionError = ExtractionError::MissingConnectInfo;
		let _: ConfigError = ConfigError::NoExtractor;
	}

	#[test]
	fn rejection_reason_variant_is_nameable() {
		let _: RejectionReason = RejectionReason::KeyExtractionFailed(ExtractionError::UntrustedProxy);
	}
}
