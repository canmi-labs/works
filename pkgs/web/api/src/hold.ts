/**
 * A reload of a page that reads live facets, held unseen until the answers kept on disk are drawn,
 * so its first frame already holds them and no shell flashes first. The head's script holds the
 * main area where the cache on disk parses and the page read a live facet before, and lifts itself
 * after `HOLD_CAP_MS` whatever happens; the client lifts it once the kept answers are drawn, the
 * scroll place set first, never where the server drew it whole or the disk holds none it lacked.
 * See ./kept.ts, and spec/web/api.md, "A reload is held until its answers show".
 */
import { tick } from 'svelte';
import { keptReader } from '@canmi/kit/state/kept';
import type { KeptAsk } from './kept.ts';

/** The mark on the document while the main area is held. */
export const HOLD = 'data-holding';
/** The mark on a document whose every live part the server drew from a kept answer. */
export const SERVED = 'data-served';
/** The mark on any other document, the live parts it drew with nothing kept as their asks' JSON. */
export const LACKING = 'data-lacking';
/** How long the head's script holds the page at most, so a fault never leaves it hidden. */
export const HOLD_CAP_MS = 1500;
/** Where the `reader` record keeps the paths whose loads read a live facet, newest first. */
export const LIVE_PATHS = 'live.paths';
/** How many such paths it keeps. */
export const LIVE_PATHS_KEPT = 50;

/**
 * The script the head runs first, reading kit's `reader` record and the disk's cache at `cacheKey`,
 * an answer matching a lacking ask by its facet and `paramsKey`, its key as `keyOf` writes it.
 */
export function holdScript(cacheKey: string): string {
	return (
		'(function(){try{var d=document.documentElement;if(d.hasAttribute(' +
		JSON.stringify(SERVED) +
		'))return;var r=JSON.parse(localStorage.getItem(' +
		JSON.stringify(keptReader().key) +
		')||"{}")[' +
		JSON.stringify(LIVE_PATHS) +
		'];if(!Array.isArray(r)||r.indexOf(location.pathname)<0)return;' +
		'var c=JSON.parse(localStorage.getItem(' +
		JSON.stringify(cacheKey) +
		')||"null"),q=c&&c.clientState&&c.clientState.queries||[];if(!q.length)return;' +
		'var l=d.getAttribute(' +
		JSON.stringify(LACKING) +
		');if(l!==null){var a=JSON.parse(l),k=function(p){var o={};' +
		'Object.keys(p||{}).sort().forEach(function(n){o[n]=String(p[n])});return JSON.stringify(o)};' +
		'if(!q.some(function(e){var y=e.queryKey||[];return a.some(function(x){' +
		'return x[0]===y[0]&&x[1]===k(y[2])})}))return}' +
		'd.setAttribute(' +
		JSON.stringify(HOLD) +
		',"");setTimeout(function(){d.removeAttribute(' +
		JSON.stringify(HOLD) +
		')},' +
		HOLD_CAP_MS +
		')}catch(e){}})()'
	);
}

/**
 * Marks `html` as drawn whole where its render drew no live part with nothing kept, `lacking` none,
 * and otherwise with the asks of those it lacked.
 */
export function fillDrawn(html: string, lacking: readonly KeptAsk[]): string {
	if (lacking.length === 0) return html.replace('<html', `<html ${SERVED}`);
	const asks = JSON.stringify(lacking).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
	return html.replace('<html', `<html ${LACKING}="${asks}"`);
}

/** Keeps `path` among those whose loads read a live facet, the page's own where none is named. */
export function readsLive(named?: string): void {
	try {
		const reader = keptReader();
		const path = named ?? location.pathname;
		const paths = reader.recall<string[]>(localStorage, LIVE_PATHS, []);
		if (paths[0] === path) return;
		const next = [path, ...paths.filter((one) => one !== path)].slice(0, LIVE_PATHS_KEPT);
		reader.remember(localStorage, LIVE_PATHS, next);
	} catch {
		// Storage turned off, or no page to name, keeps no path, and no reload is held.
	}
}

/** Where the main area of the page at a path was scrolled to, as the app keeps it. */
export type PlaceOf = (path: string) => { top: number } | undefined;

/** Shows the main area once the kept answers are drawn, at the place `placeOf` gives. */
export async function release(placeOf?: PlaceOf): Promise<void> {
	if (typeof document === 'undefined') return;
	await tick();
	await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	const root = document.documentElement;
	if (!root.hasAttribute(HOLD)) return;
	try {
		const place = placeOf?.(location.pathname);
		const content = document.getElementById('content');
		if (place && content) content.scrollTop = place.top;
	} catch {
		// Storage turned off keeps no place, and the page opens at its top.
	}
	root.removeAttribute(HOLD);
}
