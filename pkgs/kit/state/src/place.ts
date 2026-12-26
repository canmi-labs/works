/**
 * Where the reader had got to in each page's main area for one tab, and getting them back as near
 * as the page still allows: the offset where it is as it was, else the section they were in and how
 * far into it, else the top. Taken from the web repository's libs/space-ui/src/place.ts, kept in
 * the tab's record of ./index.ts; why is its spec/console/state.md, "A place comes back as near as
 * the page still allows".
 */
import type { Container, Store } from '../../behavior/src/state.ts';

const KEY = 'scroll.at';

/** Below this there is nothing to return to: a page opens at the top anyway. */
const FLOOR = 8;

/** How long a return follows a page still drawing its data, before giving up on it. */
const SETTLING_MS = 1_500;

/** The reader's own moves, which end a return at once. */
const READER_MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/** On the window, true once the reader moves before the app arrives and false once it arrives. */
const MOVED_EARLY = '__placeMovedEarly';

/** Whether the reader moved the page before the app arrived, read once. */
function movedEarly(): boolean {
	const held = window as unknown as Record<string, unknown>;
	const moved = held[MOVED_EARLY] === true;
	held[MOVED_EARLY] = false;
	return moved;
}

/**
 * The tab's last level, kept in `window.name`, which follows the tab across the domain's hosts as
 * `sessionStorage` cannot; the console's docs/shell.md, "A level's places are forgotten on leaving
 * it".
 */
const LEVEL_MARK = 'console-level:';

/** The id an address's `#hash` names, as written where it is not encoded right. */
function anchorOf(hash: string): string {
	try {
		return decodeURIComponent(hash.slice(1));
	} catch {
		return hash.slice(1);
	}
}

/**
 * The level a page stands at: its host, and there the sidebar's group it stands in, a named group
 * by the segments its address begins with and every other page the group with no name. Given
 * `home`, the first segments of that unnamed group, any other first segment is a level of its own.
 */
export function levelOf(
	url: URL | Location,
	named: readonly string[],
	home?: readonly string[],
): string {
	const path = url.pathname;
	const group = named.find((one) => path === `/${one}` || path.startsWith(`/${one}/`));
	if (group !== undefined) return `${url.host}/${group}`;
	const first = path.split('/')[1] ?? '';
	return home && first !== '' && !home.includes(first) ? `${url.host}/${first}` : url.host;
}

/** A place: the offset, how tall the page was, and the section it was in by name and depth. */
export interface Place {
	top: number;
	height: number;
	section?: { name: string; within: number };
}

/** A section of the main area, named by its heading's words, else by its order. */
function sections(scroller: HTMLElement): { name: string; top: number }[] {
	// The document's own box moves as it scrolls, where an element that scrolls stands still.
	const box = scroller.getBoundingClientRect().top;
	const base = scroller === document.scrollingElement ? box : box - scroller.scrollTop;
	const main = document.getElementById('content') ?? scroller;
	return [...main.querySelectorAll('section')].map((one, index) => ({
		name: one.querySelector('h1, h2, h3')?.textContent?.trim() || `#${index}`,
		top: one.getBoundingClientRect().top - base,
	}));
}

/** Where `scroller` stands now, as a place worth keeping or nothing. */
export function placeIn(scroller: HTMLElement): Place | undefined {
	const top = scroller.scrollTop;
	if (top < FLOOR) return undefined;
	const at = sections(scroller).findLast((one) => one.top <= top + 1);
	return {
		top,
		height: scroller.scrollHeight,
		section: at && { name: at.name, within: top - at.top },
	};
}

/** Where a place lands in the page as it stands now: the offset, the section, or the top. */
export function landing(scroller: HTMLElement, place: Place): number {
	if (Math.abs(scroller.scrollHeight - place.height) < 1) return place.top;
	const section =
		place.section && sections(scroller).find((one) => one.name === place.section?.name);
	if (section && place.section) return section.top + place.section.within;
	return 0;
}

/**
 * Takes `scroller` to `place`, following the page while it is still finding its height; the
 * reader's own move, a wheel, a touch, a key or a press, ends the following at once, and `settled`
 * is told, so a row a press folds shut is not taken for a page still drawing.
 */
export function goTo(scroller: HTMLElement, place: Place | undefined, settled?: () => void): void {
	if (!place) {
		scroller.scrollTo({ top: 0 });
		settled?.();
		return;
	}
	const until = performance.now() + SETTLING_MS;
	let following = true;
	const give = () => {
		following = false;
		settled?.();
		for (const kind of READER_MOVES) scroller.removeEventListener(kind, give);
	};
	for (const kind of READER_MOVES) scroller.addEventListener(kind, give, { passive: true });
	const step = () => {
		if (!following) return;
		scroller.scrollTo({ top: landing(scroller, place) });
		if (performance.now() < until) requestAnimationFrame(step);
		else give();
	};
	step();
}

/**
 * The places one origin keeps, in `tab`, its sitting's record, paired with `sessionStorage`, its
 * levels reckoned as `levelOf` reckons them by `named` and `home`.
 */
export function places(tab: Container, named: readonly string[], home?: readonly string[]) {
	function all(storage: Store): Record<string, Place> {
		const stored = tab.recall<Record<string, unknown>>(storage, KEY, {});
		const clean: Record<string, Place> = {};
		for (const [path, place] of Object.entries(stored)) {
			const { top, height, section } = (place ?? {}) as Partial<Place>;
			if (typeof top !== 'number' || !Number.isFinite(top) || typeof height !== 'number') continue;
			const named =
				typeof section?.name === 'string' && typeof section.within === 'number'
					? section
					: undefined;
			clean[path] = { top, height, section: named };
		}
		return clean;
	}

	/**
	 * Arriving from another level forgets this one's places, as `entered` does, written small and
	 * reckoning the level as `levelOf` does; a tab whose mark is not ours keeps what it holds, as
	 * does the browser's own back and forward.
	 */
	const enter =
		`var n=window.name,p=location.pathname,f=p.split("/")[1],H=${JSON.stringify(home ?? 0)},` +
		`g=${JSON.stringify(named)}.find(x=>(p+"/").startsWith("/"+x+"/"))||H&&!H.includes(f)&&f,` +
		`l=location.host+(g?"/"+g:""),` +
		`m=${JSON.stringify(LEVEL_MARK)},` +
		`b=(performance.getEntriesByType("navigation")[0]||{}).type==="back_forward";` +
		`if(!b&&n.indexOf(m)===0&&n.slice(m.length)!==l){var s=sessionStorage.getItem(${JSON.stringify(tab.key)});` +
		`if(s){var o=JSON.parse(s);delete o[${JSON.stringify(KEY)}];` +
		`sessionStorage.setItem(${JSON.stringify(tab.key)},JSON.stringify(o))}}window.name=m+l;`;

	/** The place kept for this path, read by the two scripts below as the record holds it. */
	const read =
		`var r=sessionStorage.getItem(${JSON.stringify(tab.key)});` +
		`var p=r&&(JSON.parse(r)[${JSON.stringify(KEY)}]||{})[location.pathname];` +
		`p=p&&typeof p.top==="number"&&isFinite(p.top)?p:null;`;

	/**
	 * SvelteKit's own return of a reload's offset, kept in its history record, turned off, and the
	 * browser's asked off, which Safari ignores and `placeScript` then overrules.
	 */
	const alone =
		'try{history.scrollRestoration="manual";var s=history.state&&history.state["sveltekit:metadata"],' +
		'k="sveltekit:history-info",h=JSON.parse(sessionStorage.getItem(k));' +
		'if(s&&h&&h[s.historyIndex]){delete h[s.historyIndex].scroll;sessionStorage.setItem(k,JSON.stringify(h))}' +
		'}catch(e){}';

	/** The reader's move before the app arrives, marked so the arrival leaves the page with them. */
	const watch =
		`try{var w=function(){window[${JSON.stringify(MOVED_EARLY)}]=true};` +
		`${JSON.stringify(READER_MOVES)}.forEach(function(k){` +
		'window.addEventListener(k,w,{passive:true,capture:true,once:true})})}catch(e){}';

	/**
	 * A reload back at its place from its first frame, in two scripts, since a page may paint
	 * before it is parsed whole: `holdScript` in the head hides the main area where a place is
	 * kept, and `placeScript`, right after `main`, sets the offset and shows it. They read the
	 * record themselves, before any module loads; what they repeat of its shape is held against
	 * `placeOf` by the test beside this file. The section's fallback waits for `goTo`.
	 */
	const holdScript =
		`(function(){try{${enter}${read}` +
		`if(p)document.documentElement.setAttribute("data-placing","")}catch(e){}${alone}${watch}})()`;
	// Set again each frame until load, the arrival or the reader's move, as the end of the page is
	// not laid out yet and Safari returns a reload to an offset of its own.
	const placeScript =
		`(function(){try{${read}var m=document.getElementById("content");` +
		`if(m&&getComputedStyle(m).overflowY==="visible")m=document.scrollingElement;` +
		`if(p&&m){var k=${JSON.stringify(MOVED_EARLY)},l=!1,f=function(){` +
		'if(k in window)return;m.scrollTop=p.top;if(!l)requestAnimationFrame(f)};' +
		'm.scrollTop=p.top;addEventListener("load",function(){l=!0},{once:!0});requestAnimationFrame(f)}}' +
		`catch(e){}document.documentElement.removeAttribute("data-placing")})()`;

	/**
	 * Keeps `place` as this path's, or forgets the path's where there is none, every other path's
	 * forgotten too where the tab keeps the page in view `alone`.
	 */
	function keepPlace(storage: Store, path: string, place: Place | undefined, alone = false): void {
		if (alone) {
			tab.remember(storage, KEY, place ? { [path]: place } : {});
			return;
		}
		const map = all(storage);
		if (!place) {
			if (!(path in map)) return;
			delete map[path];
		} else map[path] = place;
		tab.remember(storage, KEY, map);
	}

	function placeOf(storage: Store, path: string): Place | undefined {
		return all(storage)[path];
	}

	/**
	 * The tab now stands at `level`; come from another by a press, the places kept here are
	 * forgotten, so the level opens at its tops again, the browser's back and forward keeping them.
	 * Only the places, nothing else the tab keeps.
	 */
	function entered(storage: Store, level: string, pressed: boolean): void {
		const was = window.name.startsWith(LEVEL_MARK) ? window.name.slice(LEVEL_MARK.length) : level;
		if (pressed && was !== level) tab.remember(storage, KEY, {});
		window.name = LEVEL_MARK + level;
	}

	/**
	 * A layout's half: `arrived` from its `afterNavigate`, which returns a path come to from
	 * another to its place, and `moved` from its main area's scroll, which keeps the place as it
	 * moves. `path` is the address the page stands at when the frame after a scroll is drawn, and
	 * `every` whether the tab keeps every page's place, else the page in view alone, which another
	 * page's arrival forgets, so each opens at its top and a reload alone comes back.
	 */
	function follow(path: () => string, every: () => boolean = () => true) {
		/** The path whose place is being kept; none between a navigation and its arrival. */
		let placing: string | undefined;
		/** Whether the page is still being taken back, its offsets on the way there not places. */
		let returning = false;
		let pending = false;
		return {
			arrived(
				scroller: HTMLElement | undefined,
				from: URL | undefined,
				to: URL | undefined,
				traversed = false,
			) {
				if (!scroller || !to) return;
				entered(sessionStorage, levelOf(to, named, home), !traversed);
				// A reader who moved the page before the app arrived has it where they want it.
				const moved = !from && movedEarly();
				if (from?.pathname !== to.pathname && !moved) {
					if (from && !every()) tab.remember(sessionStorage, KEY, {});
					const place = placeOf(sessionStorage, to.pathname);
					// Come fresh to an anchor the address names: the one arrival carried there in motion.
					const named = !place && !from && to.hash;
					const anchor = named ? document.getElementById(anchorOf(to.hash)) : null;
					if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
					else {
						returning = true;
						goTo(scroller, place, () => (returning = false));
					}
				}
				placing = to.pathname;
			},
			moved(scroller: HTMLElement | undefined) {
				if (pending) return;
				pending = true;
				requestAnimationFrame(() => {
					pending = false;
					// A scroll while the next page replaces this one is neither page's place.
					if (!scroller || returning || placing !== path()) return;
					keepPlace(sessionStorage, placing, placeIn(scroller), !every());
				});
			},
		};
	}

	return {
		keepPlace,
		placeOf,
		entered,
		follow,
		holdScript,
		placeScript,
	};
}

export type Places = ReturnType<typeof places>;
