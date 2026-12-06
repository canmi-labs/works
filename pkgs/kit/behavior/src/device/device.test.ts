import { describe, expect, it } from 'vitest';
import { countryOf, deviceOf, placeOf, requestOf } from './device.ts';

const MAC_CHROME =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAC_SAFARI =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const WINDOWS_EDGE =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const WINDOWS_OPERA =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0';
const IPHONE_CHROME =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const ANDROID_FIREFOX = 'Mozilla/5.0 (Android 15; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0';
const LINUX_FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
const CHROMEBOOK =
	'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const HARMONY_ARKWEB =
	'Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36 ArkWeb/4.1.6.1 Mobile';
const HUAWEI_BROWSER =
	'Mozilla/5.0 (Linux; Android 12; HarmonyOS; NOH-AN00) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/99.0.4844.88 HuaweiBrowser/14.0.5.302 Mobile Safari/537.36';

describe('requestOf', () => {
	it('names the browser, the system, the city and the country', () => {
		expect(requestOf(MAC_CHROME, { city: 'Raleigh', country: 'US' })).toBe(
			'Chrome on macOS in Raleigh, United States',
		);
		expect(requestOf(MAC_SAFARI, { city: 'Osaka', country: 'JP' })).toBe(
			'Safari on macOS in Osaka, Japan',
		);
		expect(requestOf(WINDOWS_EDGE, { country: 'DE' })).toBe('Edge on Windows in Germany');
		expect(requestOf(IPHONE_CHROME, { city: 'Singapore', country: 'SG' })).toBe(
			'Chrome on iOS in Singapore',
		);
		expect(requestOf(ANDROID_FIREFOX, { country: 'GB' })).toBe(
			'Firefox on Android in the United Kingdom',
		);
		expect(requestOf(LINUX_FIREFOX)).toBe('Firefox on Linux');
		expect(requestOf(CHROMEBOOK)).toBe('Chrome on ChromeOS');
		expect(requestOf(HARMONY_ARKWEB, { city: 'Shenzhen', country: 'CN' })).toBe(
			'Chrome on HarmonyOS in Shenzhen, China',
		);
	});

	it('calls what it cannot name unknown', () => {
		expect(requestOf(WINDOWS_OPERA)).toBe('Unknown on Windows');
		expect(requestOf(HUAWEI_BROWSER)).toBe('Unknown on HarmonyOS');
		expect(requestOf('curl/8.7.1', { country: 'FR' })).toBe('Unknown on Unknown in France');
		expect(requestOf(null, { country: 'XX' })).toBe('Unknown on Unknown');
	});
});

describe('placeOf', () => {
	it('writes a city its country shares once, and a country alone with its article', () => {
		expect(placeOf('Hong Kong', 'HK')).toBe('Hong Kong');
		expect(placeOf('Kowloon', 'HK')).toBe('Kowloon, Hong Kong');
		expect(placeOf(undefined, 'NL')).toBe('the Netherlands');
		expect(placeOf('Amsterdam', 'NL')).toBe('Amsterdam, Netherlands');
		expect(placeOf('Somewhere', 'T1')).toBe('Somewhere');
	});
});

describe('countryOf', () => {
	it('passes over what names no country', () => {
		expect(countryOf('T1')).toBeUndefined();
		expect(countryOf('zz')).toBeUndefined();
	});
});

describe('deviceOf', () => {
	it('names what it knows, either part alone, or nothing', () => {
		expect(deviceOf(MAC_CHROME)).toBe('Chrome on macOS');
		expect(deviceOf(CHROMEBOOK)).toBe('Chrome on ChromeOS');
		expect(deviceOf('Example/1.0 Chrome/140.0')).toBe('Chrome');
		expect(deviceOf('Example (Windows)')).toBe('Windows');
		expect(deviceOf('Example/1.0')).toBe('');
	});
});
