/**
 * How this browser shows a moment: the timezone it shows dates in, kept in the `timezone` cookie on
 * the domain so every organization's host reads one, and how long ago a moment stood.
 * The console's docs/preferences.md, "Dates follow the reader, mail the account".
 */
import { inlineScriptString } from '../../theme/src/inline-script.ts';
import { readFields, writeFields } from './fields.ts';
import { keptTab, preference } from './kept.svelte.ts';

const LIVES = ';path=/;max-age=31536000;SameSite=Lax';

export function knownZone(zone: string): boolean {
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: zone });
		return true;
	} catch {
		return false;
	}
}

/** The zone the reader chose, none while dates follow the device, and the device's own. */
export interface Zones {
	chosen: string | undefined;
	device: string | undefined;
}

/** `zone` where it names one, none otherwise. */
const known = (zone: string | undefined) => (zone && knownZone(zone) ? zone : undefined);

/**
 * The zones as the `timezone` cookie holds them, the zone in force first and `mode=device` while
 * it follows the device, or `mode=fixed` with the device's own as `device` once one is chosen.
 */
export const timezone = preference<Zones>({
	cookie: 'timezone',
	read(raw) {
		const { first, fields } = readFields(raw);
		const zone = known(first);
		if (fields.mode === 'fixed' && zone) return { chosen: zone, device: known(fields.device) };
		return { chosen: undefined, device: zone };
	},
	write: ({ chosen, device }) =>
		chosen
			? writeFields(chosen, { mode: 'fixed', device })
			: writeFields(device, { mode: device ? 'device' : undefined }),
});

/** The zone this browser keeps, none while it follows the browser's own. */
export const displayZone = {
	get current(): string | undefined {
		return timezone.current.chosen;
	},
};

/** The zone this browser keeps, as memory holds it. */
export const chosenZone = (): string | undefined => displayZone.current;

/** The zone the device reports, read where the page runs. */
const reported = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Told of each zone a render on the server draws in, hooks.server.ts marking its request. */
export const drawing: { zone: (zone: string) => void } = { zone: () => {} };

/**
 * The zone the browser itself reports, on the server as the head's script last wrote it, UTC
 * before it ever has.
 */
export function browserZone(): string {
	if (typeof document !== 'undefined') return reported();
	const zone = timezone.current.device ?? 'UTC';
	drawing.zone(zone);
	return zone;
}

/** The zone dates are drawn in: the one kept, else the browser's own. */
export const zoneInForce = (): string => chosenZone() ?? browserZone();

/** The key in the sitting's record naming the device zone a page last reloaded for. */
export const RELOADED_KEY = 'zone.reloaded';

/**
 * Writes the device's zone into `timezone` before the first frame, on `domain` every host shares,
 * in force while it follows and as `device` once one is chosen, as `timezone` reads it. A page the
 * server drew in `drawn`, another zone than the device's that the reader did not choose, loads
 * again before its first frame, once for each zone in a sitting and only where the cookie took,
 * the guard kept in the tab's record.
 */
export function zoneScript(domain: string | undefined, drawn: string | undefined): string {
	const tab = keptTab();
	const lives = LIVES + (domain ? `;domain=${domain}` : '');
	const again = drawn
		? `if(!x&&z!==${inlineScriptString(drawn)}&&d.cookie.indexOf("timezone="+w)>=0){` +
			`var k=${inlineScriptString(tab.key)},s=sessionStorage,o=JSON.parse(s.getItem(k)||"{}");` +
			`if(o[${inlineScriptString(RELOADED_KEY)}]!==z){o.version=o.version||${tab.version};` +
			`o[${inlineScriptString(RELOADED_KEY)}]=z;s.setItem(k,JSON.stringify(o));` +
			'stop();location.reload()}}'
		: '';
	return (
		'(function(){try{var d=document,z=Intl.DateTimeFormat().resolvedOptions().timeZone,' +
		'c=d.cookie.match(/(?:^|;\\s*)timezone=([^;]*)/),v=c?c[1]:"",p=v.split("&"),' +
		'f=p[0].indexOf("=")<0?p[0]:"",x=p.indexOf("mode=fixed")>0,e=encodeURIComponent(z),' +
		'w=x&&f?f+"&mode=fixed&device="+e:e+"&mode=device";' +
		'if(z&&w!==v)d.cookie="timezone="+w+' +
		inlineScriptString(lives) +
		';' +
		again +
		'}catch(e){}})()'
	);
}

/** Keeps `zone` on `domain`, or follows the browser where none is given. */
export function saveZone(zone: string | undefined, domain: string | undefined): void {
	timezone.set({ chosen: zone, device: reported() }, domain);
}

const MINUTE = 60_000;
const UNITS: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
	['year', 365 * 24 * 60 * MINUTE],
	['month', 30 * 24 * 60 * MINUTE],
	['day', 24 * 60 * MINUTE],
	['hour', 60 * MINUTE],
	['minute', MINUTE],
];

/**
 * How long before `now` a moment stood, in the largest whole unit, its unit by a letter where
 * `brief`, as `3d ago` at the end of a narrow line.
 */
export function ago(at: number | null, now = Date.now(), brief = false): string {
	if (at === null) return 'Never';
	const past = Math.max(0, now - at);
	const [unit, size] = UNITS.find(([, length]) => past >= length) ?? ['minute', MINUTE];
	if (past < MINUTE) return 'just now';
	const style = brief ? 'narrow' : 'long';
	return new Intl.RelativeTimeFormat('en-US', { style }).format(-Math.floor(past / size), unit);
}

/** How long after `now` a moment stands, in the largest whole unit, as `in 3 days`. */
export function ahead(at: number, now = Date.now()): string {
	const left = at - now;
	if (left <= 0) return 'now';
	const [unit, size] = UNITS.find(([, length]) => left >= length) ?? ['minute', MINUTE];
	if (left < MINUTE) return 'in under a minute';
	return new Intl.RelativeTimeFormat('en-US').format(Math.floor(left / size), unit);
}
