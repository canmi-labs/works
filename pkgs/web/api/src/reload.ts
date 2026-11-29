/**
 * Whether this document came by a reload, by Navigation Timing, and where a browser has none by the
 * address the tab last showed, kept in the tab's record kit keeps as the page goes. Read once, at
 * the first asking, so the record is read after the app has wired kit. A reload asks every facet
 * the reloaded page asks again behind its cached answer.
 */
import { keptTab } from '@canmi/kit/state/kept';
import { lastAddress } from '@canmi/kit/state/last';

/** The address a page stands at, as a reload keeps it. */
const placeOf = (url: { pathname: string; search: string }) => url.pathname + url.search;

/** The reloaded page's address, none where this document did not come by a reload, once read. */
let reloaded: { at: string | undefined } | undefined;

/** Reads how this document came, and keeps its address as the page goes. */
export function detect(): string | undefined {
	const here = placeOf(location);
	let kept: string | undefined;
	try {
		const last = lastAddress(keptTab());
		kept = last.recall(sessionStorage);
		addEventListener('pagehide', () => {
			try {
				last.keep(sessionStorage, placeOf(location));
			} catch {
				// Storage the reader has turned off keeps no record, and the timing alone decides.
			}
		});
	} catch {
		// As above.
	}
	const [entry] = performance.getEntriesByType?.('navigation') ?? [];
	const reload = entry ? (entry as PerformanceNavigationTiming).type === 'reload' : kept === here;
	return reload ? here : undefined;
}

/** When this document began; an answer read before it was read before a reload. */
export const documentStart = (): number => performance.timeOrigin;

/** Whether `url`, the page a load asks for, is the page this document was reloaded at. */
export function reloadedAt(url: { pathname: string; search: string } | undefined): boolean {
	if (typeof document === 'undefined') return false;
	reloaded ??= { at: detect() };
	return reloaded.at !== undefined && (url === undefined || placeOf(url) === reloaded.at);
}
