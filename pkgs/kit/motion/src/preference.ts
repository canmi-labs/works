/**
 * Whether the console moves, the reader's own choice kept in the `motion` cookie on the domain,
 * so every organization's host reads one, and marked on the root as `data-motion` before the first
 * frame. The first visit takes the device's setting and keeps it; after it the cookie holds the
 * choice, and where the reader asks to follow the device the script reads the device again on each
 * visit. See the console's docs/preferences.md, "Motion is the reader's".
 */
import { inlineScriptString } from '../../theme/src/inline-script.ts';
import { preference } from '../../state/src/kept.svelte.ts';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** How the cookie lives, as the theme's does. */
const LIVES = ';path=/;max-age=31536000;SameSite=Lax';

/** What the cookie holds: whether to move less, and whether that follows the device. */
export interface MotionChoice {
	reduce: boolean;
	follow: boolean;
}

/** The cookie's value, `reduce&mode=device`: the setting first, then how it is kept. */
function motionValue(choice: MotionChoice): string {
	return `${choice.reduce ? 'reduce' : 'full'}&mode=${choice.follow ? 'device' : 'fixed'}`;
}

/**
 * Settle the mark before the first frame from the cookie, writing the device's setting in where
 * the cookie holds none or follows the device, on `domain` where every host shares it. The same
 * reading as `motionChoice`, written small.
 */
export function motionScript(domain: string | undefined): string {
	const lives = LIVES + (domain ? `;domain=${domain}` : '');
	return (
		'(function(){var d=document,q=matchMedia(' +
		inlineScriptString(REDUCED_QUERY) +
		').matches,c=d.cookie.match(/(?:^|;\\s*)motion=([^;]*)/),v="",k,m,r,w;' +
		'try{v=c?decodeURIComponent(c[1]):""}catch(e){}' +
		'k=v.split("&")[0];m=new URLSearchParams(v).get("mode");' +
		'r=k==="reduce";if(k!=="reduce"&&k!=="full"){r=q;m="fixed"}else if(m==="device")r=q;' +
		'else m="fixed";w=(r?"reduce":"full")+"&mode="+m;' +
		'if(w!==v)d.cookie="motion="+w+' +
		inlineScriptString(lives) +
		';d.documentElement.setAttribute("data-motion",r?"reduce":"full")})()'
	);
}

/** What the device itself asks for. */
export function deviceReduces(): boolean {
	return window.matchMedia(REDUCED_QUERY).matches;
}

/** Whether the page moves less, read off the root's mark; true on the server, which moves none. */
export function reducedMotion(): boolean {
	return typeof document === 'undefined' || document.documentElement.dataset.motion === 'reduce';
}

/**
 * Calls `on` with whether the page moves less, now and each time the root's mark moves, as a
 * save on Preferences moves it; the answer stops listening.
 */
export function watchMotion(on: (reduce: boolean) => void): () => void {
	const read = () => on(reducedMotion());
	read();
	const watch = new MutationObserver(read);
	watch.observe(document.documentElement, { attributeFilter: ['data-motion'] });
	return () => watch.disconnect();
}

/**
 * The choice as the cookie holds it, which the head's script writes the device's setting into
 * where it follows the device or holds none, so the server reads it as the browser will.
 */
export const motion = preference<MotionChoice>({
	cookie: 'motion',
	read(raw) {
		const value = raw ?? '';
		const [setting] = value.split('&');
		if (setting !== 'reduce' && setting !== 'full') return { reduce: false, follow: false };
		return {
			reduce: setting === 'reduce',
			follow: new URLSearchParams(value).get('mode') === 'device',
		};
	},
	write: motionValue,
	apply: (choice) =>
		document.documentElement.setAttribute('data-motion', choice.reduce ? 'reduce' : 'full'),
});

/** The choice as memory holds it. */
export const motionChoice = (): MotionChoice => motion.current;

/** Keep the choice on `domain` and mark the page by it at once, following taking the device's. */
export function saveMotion(choice: MotionChoice, domain: string | undefined): boolean {
	const reduce = choice.follow ? deviceReduces() : choice.reduce;
	motion.set({ reduce, follow: choice.follow }, domain);
	return reduce;
}

/** Put motion back as a first visit has it, the device's setting kept. */
export function resetMotion(domain: string | undefined): MotionChoice {
	const reduce = saveMotion({ reduce: deviceReduces(), follow: false }, domain);
	return { reduce, follow: false };
}
