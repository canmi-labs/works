/**
 * A fuse on each address the page asks, blown past `FUSE_ASKS` in `FUSE_WINDOW_MS` until the page
 * loads again, so a loop no test caught stops and is said once, to the app's reporter.
 */

/** How many asks of one address a window holds, past what any person or page asks of it. */
export const FUSE_ASKS = 30;
/** The window the asks are counted in. */
export const FUSE_WINDOW_MS = 10_000;

const asks = new Map<string, number[]>();
const blown = new Set<string>();

/** Where a blown fuse is said, `console.error` until the app names its reporter. */
let report: (message: string) => void = (message) => console.error(message);

/** Says a blown fuse to `reporter` from now on, as Sentry's `captureMessage`. */
export function reportFusesTo(reporter: (message: string) => void): void {
	report = reporter;
}

/** The address `address` is counted under, its query left off. */
const fuseOf = (address: string): string => address.split('?')[0]!;

/** Whether `address` may be asked at `now`, counting the ask where it may. */
export function admits(address: string, now = Date.now()): boolean {
	const fuse = fuseOf(address);
	if (blown.has(fuse)) return false;
	const recent = (asks.get(fuse) ?? []).filter((at) => now - at < FUSE_WINDOW_MS);
	recent.push(now);
	asks.set(fuse, recent);
	if (recent.length <= FUSE_ASKS) return true;
	blown.add(fuse);
	asks.delete(fuse);
	report(`The page asked ${fuse} ${recent.length} times in ${FUSE_WINDOW_MS} ms`);
	return false;
}

/** Every fuse whole again and every count dropped, as a load of the page finds them. */
export function mendFuses(): void {
	asks.clear();
	blown.clear();
}
