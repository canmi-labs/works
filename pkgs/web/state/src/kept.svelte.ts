/**
 * A preference kept twice, once in memory, which every reader reads, and once in a cookie on the
 * domain, which every host and every tab shares, the two kept alike both ways: a change in memory
 * is written to the cookie at once, and a change to the cookie, another tab's or the server's, is
 * read back into memory. On the server the cookie the request carried is read in its place, so a
 * page is drawn there as the browser will hold it. What is this host's alone is kept the same way
 * in a record of `localStorage` instead, the app's own, given once by `keepLocalIn`.
 */
import { page } from '$app/state';
import { cookieRaw } from '@canmi/kit/behavior/cookie';
import type { Container } from '@canmi/kit/behavior/state';
import { readFields, writeFields } from '@canmi/kit/state/fields';

/** A cookie a preference is kept in, the app's list naming each. */
export type KeptCookie = string;

/** The cookies the request carried, by name, as the root layout's server load hands them on. */
export type KeptCookies = Partial<Record<KeptCookie, string>>;

/** How a preference's cookie lives, a year on the domain. */
const LIVES = ';path=/;max-age=31536000;SameSite=Lax';

export interface Preference<T> {
	/** The cookie it is kept in. */
	cookie: KeptCookie;
	/** The cookie's field it is kept in, as ./browser/fields.ts reads one, none for all of it. */
	field?: string;
	/** What its value as kept means, the default where it holds none or nothing it reads. */
	read(raw: string | undefined): T;
	/**
	 * What is kept for `value`, none where it is the default, so nothing is kept; a whole cookie's
	 * value is written as it is, so it is written in the way of ./browser/fields.ts.
	 */
	write?(value: T): string | undefined;
	/** What the page does once the value moves, from this tab or another, as a mark on the root. */
	apply?(value: T): void;
}

export interface Kept<T> {
	/** How it is read from its cookie and written to it. */
	readonly spec: Preference<T>;
	/** The value as memory holds it, on the server as the request's cookie says. */
	readonly current: T;
	/** Holds `value` and writes it to the cookie on `domain`, putting it in force at once. */
	set(value: T, domain: string | undefined): void;
}

/** The record every fact of this host is kept in, the app's, given once before any is asked for. */
let reader: Container | undefined;

/** Keeps every fact of this host in `record`, which the app calls once as its root layout loads. */
export function keepLocalIn(record: Container): void {
	reader = record;
}

/** The record facts are kept in, refused where the app has given none. */
function local(): Container {
	if (!reader) throw new Error('keepLocalIn(record) was not called before a fact was kept');
	return reader;
}

/** Each preference's way of reading its cookie back into memory, for a change from elsewhere. */
const readers = new Set<() => void>();
/** Each fact of this host's way of reading the `reader` record back, for another tab's change. */
const locals = new Set<() => void>();

/** The cookie `name` as the request carried it, on the server alone. */
const requested = (name: KeptCookie) => (page.data as { cookies?: KeptCookies }).cookies?.[name];

/** The cookie as this page holds it, read where the browser lets it be read. */
function stored(name: KeptCookie): { raw: string | undefined } | undefined {
	try {
		return { raw: cookieRaw(name) };
	} catch {
		return undefined;
	}
}

/** What `spec` keeps of the cookie's value `raw`, its field where it is kept in one. */
const keptOf = <T>(spec: Preference<T>, raw: string | undefined) =>
	spec.field === undefined ? raw : readFields(raw).fields[spec.field];

/**
 * A preference kept as `spec` says. Memory takes the cookie as the module loads, before the page
 * hydrates, so the first frame the browser draws matches the server's; where that read fails it
 * stands at the default and reads again once the page has loaded.
 */
export function preference<T>(spec: Preference<T>): Kept<T> {
	const browser = typeof document !== 'undefined';
	const first = browser ? stored(spec.cookie) : undefined;
	const memory = $state({ value: spec.read(keptOf(spec, first?.raw)) });

	/** Takes the cookie into memory where it now says something else, and puts it in force. */
	const reread = () => {
		const now = stored(spec.cookie);
		if (!now) return;
		const value = spec.read(keptOf(spec, now.raw));
		if (Object.is(value, memory.value) || same(value, memory.value)) return;
		memory.value = value;
		spec.apply?.(value);
	};

	if (browser) {
		readers.add(reread);
		if (!first) window.addEventListener('load', reread, { once: true });
	}

	return {
		spec,
		get current() {
			return browser ? memory.value : spec.read(keptOf(spec, requested(spec.cookie)));
		},
		set(value, domain) {
			memory.value = value;
			const written = spec.write?.(value);
			const { field } = spec;
			// A field is written into the cookie as it stands, every other field kept.
			const now = field === undefined ? undefined : readFields(stored(spec.cookie)?.raw);
			const raw = now ? writeFields(now.first, { ...now.fields, [field!]: written }) : written;
			const scope = domain ? `;domain=${domain}` : '';
			// The host's own cookie, were there one, is ended first, as it would be read before it.
			if (domain) document.cookie = `${spec.cookie}=;path=/;max-age=0`;
			document.cookie =
				raw === undefined
					? `${spec.cookie}=;path=/;max-age=0${scope}`
					: `${spec.cookie}=${raw}${LIVES}${scope}`;
			spec.apply?.(value);
		},
	};
}

/** A fact of this host alone, kept in memory and in the `reader` record of `localStorage`. */
export interface LocalKept<T> {
	/** The value as memory holds it, the fallback on the server, which cannot read the record. */
	readonly current: T;
	/** Holds `value` and writes it to the record. */
	set(value: T): void;
}

const made = new Map<string, LocalKept<unknown>>();

/** The record as this page holds it, read where the browser lets it be read. */
function recalled<T>(name: string, fallback: T): { value: T } | undefined {
	try {
		return { value: local().recall(localStorage, name, fallback) };
	} catch {
		return undefined;
	}
}

/**
 * The fact `name` of this host, `fallback` where none is kept, one for every reader asking for it.
 * Memory takes the record as it is first asked for, and reads it again once the page has loaded
 * where that read failed.
 */
export function localKept<T>(name: string, fallback: T): LocalKept<T> {
	const known = made.get(name);
	if (known) return known as LocalKept<T>;
	const browser = typeof document !== 'undefined';
	const first = browser ? recalled(name, fallback) : undefined;
	const memory = $state({ value: first?.value ?? fallback });
	const reread = () => {
		const now = recalled(name, fallback);
		if (now && !same(now.value, memory.value)) memory.value = now.value;
	};
	if (browser) {
		locals.add(reread);
		if (!first) window.addEventListener('load', reread, { once: true });
	}
	const kept: LocalKept<T> = {
		get current() {
			return browser ? memory.value : fallback;
		},
		set(value) {
			memory.value = value;
			try {
				local().remember(localStorage, name, value);
			} catch {
				// Storage the reader has turned off keeps memory alone, for this page.
			}
		},
	};
	made.set(name, kept);
	return kept;
}

/** Whether two values read from a cookie say the same, a choice of several fields read whole. */
function same(a: unknown, b: unknown): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/** The browser's cookie store, which tells a page of a change any tab made, where it has one. */
interface CookieStore {
	addEventListener(type: 'change', listener: () => void): void;
	removeEventListener(type: 'change', listener: () => void): void;
}

/**
 * Reads every preference back into memory at each change to a cookie any tab makes, where the
 * browser tells of one, and each time the page is shown again, and every fact of this host at each
 * change another tab makes to the record; the answer stops listening.
 */
export function followKept(): () => void {
	const all = () => {
		for (const reread of readers) reread();
	};
	const record = (event: StorageEvent) => {
		if (event.key !== null && event.key !== reader?.key) return;
		for (const reread of locals) reread();
	};
	window.addEventListener('storage', record);
	const store = (globalThis as { cookieStore?: CookieStore }).cookieStore;
	const shown = () => {
		if (document.visibilityState === 'visible') all();
	};
	store?.addEventListener('change', all);
	document.addEventListener('visibilitychange', shown);
	return () => {
		store?.removeEventListener('change', all);
		document.removeEventListener('visibilitychange', shown);
		window.removeEventListener('storage', record);
	};
}
