/**
 * The device a browser's user agent names and the place a request came from, in a few short
 * words, `deviceOf` for a notice and the Sessions page, `requestOf` for where a sign-up began,
 * an unknown part named so there. See spec/kit/behavior.md.
 */

/** Each browser by a mark its user agent carries, the first found naming it, as Edge says so. */
const BROWSERS: readonly (readonly [RegExp, string | undefined])[] = [
	[/\bEdgA?\/|\bEdgiOS\//, 'Edge'],
	// Browsers built on another's engine that name it too, told apart only to be left unknown.
	[/\bOPR\/|\bOPT\/|\bSamsungBrowser\/|\bYaBrowser\/|\bUCBrowser\/|\bHuaweiBrowser\//, undefined],
	[/\bFirefox\/|\bFxiOS\//, 'Firefox'],
	[/\bChrome\/|\bCriOS\//, 'Chrome'],
	[/\bVersion\/[\d.]+.*\bSafari\//, 'Safari'],
];

/** Each system by a mark its user agent carries, the first found naming it. */
const SYSTEMS: readonly (readonly [RegExp, string])[] = [
	[/\biPhone\b|\biPad\b|\biPod\b/, 'iOS'],
	[/\bHarmonyOS\b|\bOpenHarmony\b/, 'HarmonyOS'],
	[/\bAndroid\b/, 'Android'],
	[/\bCrOS\b/, 'ChromeOS'],
	[/\bWindows\b/, 'Windows'],
	[/\bMac OS X\b|\bMacintosh\b/, 'macOS'],
	[/\bLinux\b/, 'Linux'],
];

/** The countries English names with `the` before them, among those a request may come from. */
const WITH_THE = new Set([
	'AE',
	'BS',
	'CF',
	'CZ',
	'DO',
	'GB',
	'GM',
	'KM',
	'MH',
	'MV',
	'NL',
	'PH',
	'US',
]);

/** The names a person says where English's standard one is longer, as Hong Kong for HK. */
const SAID: Readonly<Record<string, string>> = {
	HK: 'Hong Kong',
	MO: 'Macao',
	PS: 'Palestine',
	MM: 'Myanmar',
};

/** What a browser or a system the tables do not name is called in `requestOf`. */
const UNKNOWN = 'Unknown';

const found = <T>(agent: string, table: readonly (readonly [RegExp, T])[]): T | undefined =>
	table.find(([mark]) => mark.test(agent))?.[1];

/** The browser `agent` names, Chrome, Safari, Firefox or Edge, or none. */
export const browserOf = (agent: string): string | undefined => found(agent, BROWSERS);

/** The system `agent` names, or none. */
export const systemOf = (agent: string): string | undefined => found(agent, SYSTEMS);

/** "Chrome on macOS", either part alone, or the empty string where it names neither. */
export function deviceOf(agent: string): string {
	const browser = browserOf(agent);
	const system = systemOf(agent);
	return browser && system ? `${browser} on ${system}` : (browser ?? system ?? '');
}

/** `country`, a two-letter code, named in English, or none for a code naming no country. */
export function countryOf(country: string | undefined): string | undefined {
	if (!country || !/^[A-Z]{2}$/.test(country) || country === 'XX' || country === 'T1') return;
	const name = SAID[country] ?? new Intl.DisplayNames(['en'], { type: 'region' }).of(country);
	return name && name !== country ? name : undefined;
}

/**
 * Where a request came from, `Raleigh, United States`, or `the United States` with no city, the
 * city alone where it is the country's name, as `Singapore`, or none where nothing is known.
 */
export function placeOf(city: string | undefined, country: string | undefined): string | undefined {
	const nation = countryOf(country);
	if (!city) return nation && country && WITH_THE.has(country) ? `the ${nation}` : nation;
	if (!nation || city.toLowerCase() === nation.toLowerCase()) return city;
	return `${city}, ${nation}`;
}

/** Where a request came from, its city and its country as Cloudflare gives them. */
export type Place = { city?: string; country?: string };

/** `Chrome on macOS in Raleigh, United States` for `agent` and `place`, an unknown named so. */
export function requestOf(agent: string | null | undefined, place: Place = {}): string {
	const browser = (agent && browserOf(agent)) || UNKNOWN;
	const system = (agent && systemOf(agent)) || UNKNOWN;
	const where = placeOf(place.city, place.country);
	return where ? `${browser} on ${system} in ${where}` : `${browser} on ${system}`;
}
