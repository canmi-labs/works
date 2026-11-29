// A preference kept in memory and in its cookie both ways, read from the request on the server.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { record } from '../../behavior/src/state.ts';
import {
	followKept,
	keepLocalIn,
	keepRequestIn,
	keepTabIn,
	keptReader,
	keptTab,
	localKept,
	preference,
	SeamNotWired,
} from './kept.svelte.ts';

/** The cookies the request being drawn carried, as the app's reader hands them on. */
const request = { cookies: {} as Record<string, string> };
keepRequestIn((name) => request.cookies[name]);
keepLocalIn(record('state', []));

/** A page whose cookies are `jar`, which a write changes as a browser's does, listeners kept. */
function pageWith(jar: Record<string, string>, { broken = false } = {}) {
	const heard = new Map<string, () => void>();
	const changes = new Map<string, () => void>();
	const document = {
		visibilityState: 'visible',
		get cookie() {
			if (broken) throw new Error('No cookies here');
			return Object.entries(jar)
				.map(([name, value]) => `${name}=${value}`)
				.join('; ');
		},
		set cookie(line: string) {
			const [pair = ''] = line.split(';');
			const name = pair.slice(0, pair.indexOf('='));
			const value = pair.slice(pair.indexOf('=') + 1);
			if (line.includes('max-age=0')) delete jar[name];
			else jar[name] = value;
		},
		addEventListener: (type: string, on: () => void) => heard.set(type, on),
		removeEventListener: (type: string) => heard.delete(type),
	};
	const window = {
		addEventListener: (type: string, on: () => void) => heard.set(type, on),
		removeEventListener: (type: string) => heard.delete(type),
	};
	const cookieStore = {
		addEventListener: (type: string, on: () => void) => changes.set(type, on),
		removeEventListener: (type: string) => changes.delete(type),
	};
	vi.stubGlobal('document', document);
	vi.stubGlobal('window', window);
	vi.stubGlobal('cookieStore', cookieStore);
	return { document, heard, changes, unbreak: () => (broken = false) };
}

/** A switch kept in `switches`, on unless the field holds `off`, marking each value it takes. */
function corners(marks: boolean[] = []) {
	return preference<boolean>({
		cookie: 'switches',
		field: 'squircle',
		read: (raw) => raw !== 'off',
		write: (on) => (on ? undefined : 'off'),
		apply: (on) => marks.push(on),
	});
}

afterEach(() => vi.unstubAllGlobals());

describe('preference', () => {
	it('takes the cookie into memory as it is made, and reads memory after', () => {
		const jar = { switches: 'squircle=off' };
		pageWith(jar);
		const kept = corners();
		expect(kept.current).toBe(false);
		delete (jar as Record<string, string>).switches;
		expect(kept.current).toBe(false);
	});

	it('writes a change to the cookie on the domain and puts it in force at once', () => {
		const jar: Record<string, string> = {};
		pageWith(jar);
		const marks: boolean[] = [];
		const kept = corners(marks);
		kept.set(false, '.example.com');
		expect(kept.current).toBe(false);
		expect(jar).toEqual({ switches: 'squircle=off' });
		expect(marks).toEqual([false]);
		kept.set(true, '.example.com');
		expect(jar).toEqual({});
	});

	it('reads back a change another tab made, at the browser telling and when shown again', () => {
		const jar: Record<string, string> = {};
		const { changes, heard, document } = pageWith(jar);
		const marks: boolean[] = [];
		const kept = corners(marks);
		const stop = followKept();
		jar.switches = 'squircle=off';
		changes.get('change')!();
		expect(kept.current).toBe(false);
		expect(marks).toEqual([false]);
		delete jar.switches;
		document.visibilityState = 'hidden';
		heard.get('visibilitychange')!();
		expect(kept.current).toBe(false);
		document.visibilityState = 'visible';
		heard.get('visibilitychange')!();
		expect(kept.current).toBe(true);
		stop();
		expect(changes.size).toBe(0);
	});

	it('stands at the default where the cookie cannot be read, and reads it again once loaded', () => {
		const jar = { switches: 'squircle=off' };
		const { heard, unbreak } = pageWith(jar, { broken: true });
		const kept = corners();
		expect(kept.current).toBe(true);
		unbreak();
		heard.get('load')!();
		expect(kept.current).toBe(false);
	});

	it('reads on the server the cookie the request carried', () => {
		const kept = corners();
		request.cookies = { switches: 'squircle=off' };
		expect(kept.current).toBe(false);
		request.cookies = {};
		expect(kept.current).toBe(true);
	});
});

describe('seams', () => {
	it('refuses by name a seam read before the app gave it', async () => {
		vi.resetModules();
		const fresh = await import('./kept.svelte.ts');
		const kept = fresh.preference<boolean>({ cookie: 'switches', read: (raw) => raw === 'on' });
		expect(() => kept.current).toThrow(fresh.SeamNotWired);
		expect(() => kept.current).toThrow('keepRequestIn(read)');
		expect(() => fresh.keptTab()).toThrow('keepTabIn(record)');
		vi.stubGlobal('document', {});
		expect(() => fresh.localKept('example.open', false)).toThrow('keepLocalIn(record)');
	});

	it('hands back the host record the app gave', () => {
		const reader = record('state', []);
		keepLocalIn(reader);
		expect(keptReader()).toBe(reader);
	});

	it('hands back the tab record the app gave', () => {
		expect(() => keptTab()).toThrow(SeamNotWired);
		const tab = record('state', []);
		keepTabIn(tab);
		expect(keptTab()).toBe(tab);
	});
});

describe('localKept', () => {
	it("keeps a fact of this host in the record, and reads back another tab's change", () => {
		const items: Record<string, string> = {};
		const { heard } = pageWith({});
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => items[key] ?? null,
			setItem: (key: string, value: string) => (items[key] = value),
		});
		const fold = localKept('example.open', false);
		expect(fold.current).toBe(false);
		fold.set(true);
		expect(JSON.parse(items.state ?? '{}')['example.open']).toBe(true);
		const stop = followKept();
		items.state = JSON.stringify({ version: 1, 'example.open': false });
		(heard.get('storage') as unknown as (event: { key: string }) => void)({ key: 'state' });
		expect(fold.current).toBe(false);
		stop();
	});
});
