/**
 * The page's theme, marked as `data-theme` on the document's root: a script settles it before the
 * first frame from the reader's cookie and keeps following the system and the sun while the page
 * is open, and a switch or a saved choice moves it after. Any element below may carry a mark of its
 * own, spec/design/styles.md, "A theme is a mark, and any element may carry one".
 */
import { cookieValue } from '../../behavior/src/cookie.ts';
import {
	choiceOf,
	paintOf,
	parseTheme,
	sunTheme,
	themeValue,
	type Choice,
	type Stored,
	type Theme,
} from './choice.ts';
import { inlineScriptString } from './inline-script.ts';
import type { Sun } from './sun.ts';

export * from './choice.ts';

const SYSTEM_DARK_QUERY = '(prefers-color-scheme:dark)';

/** How the cookie lives, written by the server and by a switch alike, so the two never disagree. */
export const themeCookieOptions = { path: '/', maxAge: 31_536_000, sameSite: 'lax' } as const;

// Every transition and animation off for the one frame a color moves, see withoutTransitions.
const SUPPRESS = '*,*::before,*::after{transition:none!important;animation:none!important}';

/**
 * Settle the mark before the first frame, and again whenever the system's preference moves, the
 * sun rises or sets, or the tab comes back from hiding, reading the cookie afresh each time as
 * `parseTheme`, `isDay` and `paintOf` read it, written small. Only a change nobody pressed for
 * turns, marking the root `theme-turn` for turn.css; the first frame cuts. It writes no cookie, as
 * the server keeps the sun's times and a switch keeps the choice. Copied whole into src/error.html,
 * held equal by src/error.test.ts.
 */
export const themeScript =
	'(function(){var d=document,h=d.documentElement,q=matchMedia(' +
	inlineScriptString(SYSTEM_DARK_QUERY) +
	'),t;function s(a){var c=d.cookie.match(/(?:^|;\\s*)theme=([^;]*)/),' +
	'v="";try{v=c?decodeURIComponent(c[1]):""}catch(e){}' +
	'var f=new URLSearchParams(v),k=v.split("&")[0],m=f.get("mode"),' +
	'u=f.get("sun")||"",z=new Date(),x=z.getUTCHours()*60+z.getUTCMinutes(),w,r,e,n,y,g;' +
	'if(k!=="light"&&k!=="dark"){k="light";m="system"}else if(m!=="system"&&m!=="sun")m="fixed";' +
	'if(u==="day"||u==="night")w=u==="day";' +
	'else if(/^\\d{1,4}-\\d{1,4}$/.test(u)){r=+u.split("-")[0];e=+u.split("-")[1];' +
	'w=(x-r+1440)%1440<(e-r+1440)%1440;clearTimeout(t);' +
	't=setTimeout(function(){s(1)},(((w?e:r)-x+1440)%1440||1440)*6e4-z.getUTCSeconds()*1e3+1e3)}' +
	'n=m==="fixed"?k:m==="sun"&&w!==void 0?w?"light":"dark":q.matches?"dark":"light";' +
	'if(h.getAttribute("data-theme")!==n){g=function(){if(d.body){y=d.createElement("style");' +
	'y.textContent=' +
	inlineScriptString(SUPPRESS) +
	';d.head.appendChild(y)}h.setAttribute("data-theme",n);if(y){void h.offsetHeight;y.remove()}};' +
	'if(a&&d.startViewTransition&&!d.hidden&&h.getAttribute("data-motion")!=="reduce"){h.classList.add("theme-turn");' +
	'd.startViewTransition(g).finished.finally(function(){h.classList.remove("theme-turn")})}else g()}}' +
	's();q.addEventListener("change",function(){s(1)});' +
	'd.addEventListener("visibilitychange",function(){if(!d.hidden)s(1)})})()';

/** What the server settles from the cookie and today's sun where it knows the reader's place. */
export interface Settled {
	choice: Choice;
	/** The cookie's value as it should now stand, written where it differs from the one read. */
	value: string;
}

/**
 * Read the cookie and take in today's sun, so the script can follow it. No cookie is a reader
 * following their system, which is what they have chosen until they choose.
 */
export function settleTheme(value: string | undefined, sun: Sun | undefined): Settled {
	const stored = parseTheme(value) ?? { theme: 'light', mode: 'system' };
	const known = sun ?? stored.sun;
	const settled: Stored = known ? { ...stored, sun: known } : stored;
	return { choice: choiceOf(settled), value: themeValue(settled) };
}

/** The cookie as the page holds it, its sun the server's last. */
export function storedTheme(): Stored | undefined {
	return parseTheme(cookieValue('theme'));
}

/** The color `choice` paints on this page now, the system's and the sun's asked of the browser. */
export function paintNow(choice: Choice, now: Date = new Date()): Theme {
	const system: Theme = window.matchMedia(SYSTEM_DARK_QUERY).matches ? 'dark' : 'light';
	return paintOf(choice, system, sunTheme(storedTheme()?.sun, now));
}

/**
 * The cookies a switch writes, the one on `domain` and, before it, the end of any this host kept
 * for itself, which would otherwise be read first.
 */
export function themeCookies(stored: Stored, domain?: string): string[] {
	const own = domain ? ['theme=;path=/;max-age=0'] : [];
	const lives = `;path=${themeCookieOptions.path};max-age=${themeCookieOptions.maxAge};SameSite=Lax`;
	return [...own, `theme=${themeValue(stored)}${lives}${domain ? `;domain=${domain}` : ''}`];
}

/** The theme on screen, read off the root's mark, which the script sets whether a cookie was. */
export function currentTheme(root: Element = document.documentElement): Theme {
	return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

/**
 * Move the mark with every transition switched off, then on again: a theme repaints in one frame,
 * and anything easing a color would ease this one too. The layout read between the writes is what
 * commits the new values under the rule rather than after it.
 */
function withoutTransitions(change: () => void, root: Element): void {
	const owner = root.ownerDocument as Document | undefined;
	if (!owner?.head) {
		change();
		return;
	}
	const suppress = owner.createElement('style');
	suppress.textContent = SUPPRESS;
	owner.head.appendChild(suppress);
	change();
	void (root as HTMLElement).offsetHeight;
	suppress.remove();
}

/** Paint a theme at once, as a press does: the mark is the whole of it. */
export function applyTheme(theme: Theme, root: Element = document.documentElement): void {
	withoutTransitions(() => root.setAttribute('data-theme', theme), root);
}
