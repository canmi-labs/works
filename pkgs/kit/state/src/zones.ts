/**
 * The timezones a reader picks from, grouped and found by typing, each told by its time of day, as
 * design's zone choice offers them. Moved from the console, spec/kit/state.md.
 */

/** What the zone choice offers, suggested zones then regions, or the zones a search names. */
export interface ZoneGroup {
	/** Its heading, none for what a search found. */
	heading: string | null;
	zones: string[];
}

const OTHER = 'Other';
const SUGGESTED = 'Suggested';

const plain = (text: string) =>
	text
		.toLowerCase()
		.replace(/[/_-]+/g, ' ')
		.trim();
const cityOf = (zone: string) => plain(zone.split('/').at(-1) ?? zone);
const regionOf = (zone: string) => (zone.includes('/') ? (zone.split('/')[0] ?? OTHER) : OTHER);

function found(zones: readonly string[], query: string): string[] {
	const terms = query.split(/\s+/);
	const matched = zones.filter((zone) => terms.every((term) => plain(zone).includes(term)));
	const leading = (zone: string) => (cityOf(zone).startsWith(query) ? 0 : 1);
	return matched.toSorted((one, other) => leading(one) - leading(other));
}

/** The groups to draw for `query`, each zone in one alone, as an option's value is its identity. */
export function zoneGroups(
	zones: readonly string[],
	query: string,
	suggested: readonly (string | undefined)[],
): ZoneGroup[] {
	const asked = plain(query);
	if (asked !== '') {
		const matched = found(zones, asked);
		return matched.length > 0 ? [{ heading: null, zones: matched }] : [];
	}
	const first = [...new Set(suggested)].filter(
		(zone): zone is string => zone !== undefined && zones.includes(zone),
	);
	const regions = new Map<string, string[]>();
	for (const zone of zones.toSorted()) {
		if (first.includes(zone)) continue;
		const region = regionOf(zone);
		regions.set(region, [...(regions.get(region) ?? []), zone]);
	}
	const named = [...regions.keys()].toSorted((one, other) =>
		one === OTHER ? 1 : other === OTHER ? -1 : one.localeCompare(other),
	);
	return [
		...(first.length > 0 ? [{ heading: SUGGESTED, zones: first }] : []),
		...named.map((heading) => ({ heading, zones: regions.get(heading) ?? [] })),
	];
}

/** The zone this device is set to, where it is one of `zones`. */
export function deviceZone(zones: readonly string[]): string | undefined {
	const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	return zones.includes(zone) ? zone : undefined;
}

const clocks = new Map<string, Intl.DateTimeFormat>();

/** The time of day in `zone` at `at`, each formatter kept as a long list asks for many. */
export function zoneClock(zone: string, at: number): string {
	let clock = clocks.get(zone);
	if (!clock) {
		clock = new Intl.DateTimeFormat('en-GB', {
			timeZone: zone,
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		});
		clocks.set(zone, clock);
	}
	return clock.format(at);
}

const MINUTE = 60_000;

/** Tells the time now and at the start of each minute, until what it gives back is called. */
export function everyMinute(tell: (at: number) => void): () => void {
	let timer: ReturnType<typeof setTimeout>;
	const tick = () => {
		const at = Date.now();
		tell(at);
		timer = setTimeout(tick, MINUTE - (at % MINUTE));
	};
	tick();
	return () => clearTimeout(timer);
}
