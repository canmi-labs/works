/**
 * A page left open across a deploy asks for a module the new one no longer serves, so it goes
 * where it was headed whole, once. The console's docs/development.md, "A deploy is met by a whole
 * load".
 */
import { navigating } from '$app/state';
import type { Container } from '@canmi/kit/behavior/state';

/** What each browser says when a module it imports is not there, Chrome, Safari and Firefox. */
const MISSING = [
	'Failed to fetch dynamically imported module',
	'Importing a module script failed',
	'error loading dynamically imported module',
];

const KEY = 'redeployed.left';

/** How soon a second miss for one address after a whole load counts as the same, not a deploy. */
const AGAIN_MS = 10_000;

/** Whether a move is owed a whole load, once a hover's read ahead met the missing module. */
let stale = false;

/** Whether this page is leaving whole as its start met a missing module, which nobody is told. */
let leaving = false;

/** Whether `error` is a module the browser could not fetch. */
export function missingModule(error: unknown): boolean {
	const message = error instanceof Error ? error.message : String(error);
	return MISSING.some((one) => message.includes(one));
}

/** Loads `url` whole unless `tab` says this tab just did for it, so it is told once. */
function leaveFor(url: URL, tab: Container): boolean {
	const now = Date.now();
	try {
		const left = tab.recall(sessionStorage, KEY, { href: '', at: 0 });
		if (left.href === url.href && now - left.at < AGAIN_MS) return false;
		tab.remember(sessionStorage, KEY, { href: url.href, at: now });
	} catch {
		// No storage at all, so nothing guards a loop and the error is told instead.
		return false;
	}
	location.assign(url.href);
	return true;
}

/**
 * A move under way meeting a missing module goes to its address whole, and a hover's read ahead
 * marks the next move to. True where the error is answered so, and not one to report.
 */
export function redeployed(error: unknown, url: URL, tab: Container): boolean {
	if (!missingModule(error)) return false;
	if (navigating.to?.url.href === url.href) return leaveFor(url, tab);
	stale = true;
	return true;
}

/**
 * A start meeting a missing module, which reaches no `handleError` and rejects unhandled, loads
 * the page whole once. True where it is answered so.
 */
export function startMissed(error: unknown, tab: Container): boolean {
	if (!missingModule(error)) return false;
	leaving = leaveFor(new URL(location.href), tab);
	return leaving;
}

/** Whether `error` is the missing module this page is leaving for, an event to send nobody. */
export function leftFor(error: unknown): boolean {
	return leaving && missingModule(error);
}

/** A move a hover found stale, taken whole instead, from the layout's `beforeNavigate`. */
export function wholeIfStale(to: URL | undefined, cancel: () => void): void {
	if (!stale || !to || to.origin !== location.origin) return;
	cancel();
	location.assign(to.href);
}
