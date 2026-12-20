import { afterEach, describe, expect, it, vi } from 'vitest';
import { record } from '../../behavior/src/state.ts';
import { keepRequestIn, keepTabIn } from './kept.svelte.ts';
import {
	ago,
	browserZone,
	displayZone,
	drawing,
	RELOADED_KEY,
	saveZone,
	timezone,
	zoneInForce,
	zoneScript,
} from './zone.ts';

/** What the app's reader read from the request's cookies, for a page drawn on the server. */
const request = { data: {} as { cookies?: Record<string, string> } };
keepRequestIn((name) => request.data.cookies?.[name]);
/** The tab's sitting record the reload guard is kept in. */
keepTabIn(record('state', []));

afterEach(() => vi.unstubAllGlobals());

describe('timezone', () => {
	it('reads the zone in force, whether it was chosen, and the device’s own', () => {
		const { read } = timezone.spec;
		expect(read('Asia%2FTokyo&mode=fixed&device=America%2FNew_York')).toEqual({
			chosen: 'Asia/Tokyo',
			device: 'America/New_York',
		});
		expect(read('America%2FNew_York&mode=device')).toEqual({
			chosen: undefined,
			device: 'America/New_York',
		});
		expect(read('Etc%2FGMT%2B5&mode=device').device).toBe('Etc/GMT+5');
		expect(read(undefined)).toEqual({ chosen: undefined, device: undefined });
		expect(read('Mars%2FOlympus&mode=fixed')).toEqual({ chosen: undefined, device: undefined });
	});

	it('reads on the server the zones the request carried, UTC before the browser ever reported', () => {
		request.data = {};
		expect(displayZone.current).toBeUndefined();
		expect(browserZone()).toBe('UTC');
		request.data = { cookies: { timezone: 'America%2FNew_York&mode=device' } };
		expect(zoneInForce()).toBe('America/New_York');
		request.data = {
			cookies: { timezone: 'Asia%2FTokyo&mode=fixed&device=America%2FNew_York' },
		};
		expect(zoneInForce()).toBe('Asia/Tokyo');
		expect(browserZone()).toBe('America/New_York');
	});

	it('tells the server of the zone a render draws in where it guessed the device’s alone', () => {
		const told: string[] = [];
		drawing.zone = (zone) => told.push(zone);
		request.data = {};
		zoneInForce();
		request.data = { cookies: { timezone: 'Asia%2FTokyo&mode=fixed&device=Europe%2FParis' } };
		zoneInForce();
		request.data = { cookies: { timezone: 'America%2FNew_York&mode=device' } };
		zoneInForce();
		expect(told).toEqual(['UTC', 'America/New_York']);
		drawing.zone = () => {};
	});
});

describe('zoneScript', () => {
	const run = (cookie: string, zone = 'America/New_York') => {
		const store = { cookie };
		new Function('document', 'Intl', zoneScript('example.com', undefined))(store, {
			DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }),
		});
		return store.cookie;
	};
	const LIVES = ';path=/;max-age=31536000;SameSite=Lax;domain=example.com';

	it('writes the device’s zone in force where it follows, and nothing where it holds it', () => {
		expect(run('motion=full')).toBe(`timezone=America%2FNew_York&mode=device${LIVES}`);
		expect(run('timezone=America%2FNew_York&mode=device')).toBe(
			'timezone=America%2FNew_York&mode=device',
		);
		expect(run('timezone=Asia%2FTokyo&mode=device')).toBe(
			`timezone=America%2FNew_York&mode=device${LIVES}`,
		);
	});

	it('keeps a chosen zone in force and writes the device’s beside it', () => {
		const chosen = 'timezone=Asia%2FTokyo&mode=fixed&device=America%2FNew_York';
		expect(run(chosen)).toBe(chosen);
		expect(run(chosen, 'Europe/Paris')).toBe(
			`timezone=Asia%2FTokyo&mode=fixed&device=Europe%2FParis${LIVES}`,
		);
	});

	it('reads the cookie as timezone.read does, a zone with a plus kept whole', () => {
		const written = run('', 'Etc/GMT+5').split(';')[0]!.slice('timezone='.length);
		expect(timezone.spec.read(written)).toEqual({ chosen: undefined, device: 'Etc/GMT+5' });
	});
});

describe('zoneScript on a page drawn in a zone', () => {
	/** A sitting's storage, as much of it as the script reads. */
	const sitting = () => {
		const items = new Map<string, string>();
		return {
			items,
			getItem: (key: string) => items.get(key) ?? null,
			setItem: (key: string, value: string) => void items.set(key, value),
		};
	};
	/** A cookie jar that takes what is written, or one that refuses it. */
	const jar = (cookie: string, takes = true) => ({
		get cookie() {
			return cookie;
		},
		set cookie(line: string) {
			if (takes) cookie = line.split(';')[0]!;
		},
	});
	const load = (
		page: { cookie: string },
		drawn: string,
		storage: ReturnType<typeof sitting> | null = sitting(),
		zone = 'America/New_York',
	) => {
		let reloads = 0;
		const script = zoneScript('example.com', drawn);
		const session = storage ?? {
			getItem: () => {
				throw new Error('blocked');
			},
		};
		new Function('document', 'Intl', 'sessionStorage', 'stop', 'location', script)(
			page,
			{ DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) },
			session,
			() => {},
			{ reload: () => reloads++ },
		);
		return reloads;
	};

	it('loads once again where the server guessed another zone than the device’s', () => {
		const storage = sitting();
		const page = jar('');
		expect(load(page, 'UTC', storage)).toBe(1);
		expect(page.cookie).toBe('timezone=America%2FNew_York&mode=device');
		expect(JSON.parse(storage.items.get('state')!)).toEqual({
			version: 1,
			[RELOADED_KEY]: 'America/New_York',
		});
		expect(load(page, 'America/New_York', storage)).toBe(0);
	});

	it('loads no more than once for a zone in a sitting, though the server still guesses wrong', () => {
		const storage = sitting();
		expect(load(jar(''), 'UTC', storage)).toBe(1);
		expect(load(jar(''), 'UTC', storage)).toBe(0);
		expect(load(jar(''), 'UTC', storage, 'Asia/Tokyo')).toBe(1);
	});

	it('keeps what else the sitting holds', () => {
		const storage = sitting();
		storage.items.set('state', JSON.stringify({ version: 1, places: { '/': 3 } }));
		load(jar(''), 'UTC', storage);
		expect(JSON.parse(storage.items.get('state')!).places).toEqual({ '/': 3 });
	});

	it('never loads again where the cookie or the sitting’s storage is refused', () => {
		expect(load(jar('', false), 'UTC')).toBe(0);
		expect(load(jar(''), 'UTC', null)).toBe(0);
	});

	it('never loads again where the reader chose the zone, or the guess was right', () => {
		const chosen = 'timezone=Asia%2FTokyo&mode=fixed&device=Europe%2FParis';
		expect(load(jar(chosen), 'Europe/Paris')).toBe(0);
		expect(load(jar(''), 'America/New_York')).toBe(0);
	});
});

describe('saveZone', () => {
	it('keeps a chosen zone with the device’s, and follows the device where none is given', () => {
		const written: string[] = [];
		vi.stubGlobal('document', {
			get cookie() {
				return '';
			},
			set cookie(line: string) {
				written.push(line);
			},
		});
		vi.stubGlobal('Intl', {
			...Intl,
			DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'America/New_York' }) }),
		});
		saveZone('Asia/Shanghai', 'example.com');
		expect(written.at(-1)).toBe(
			'timezone=Asia%2FShanghai&mode=fixed&device=America%2FNew_York' +
				';path=/;max-age=31536000;SameSite=Lax;domain=example.com',
		);
		saveZone(undefined, undefined);
		expect(written.at(-1)).toBe(
			'timezone=America%2FNew_York&mode=device;path=/;max-age=31536000;SameSite=Lax',
		);
	});
});

const NOW = Date.parse('2026-11-08T18:30:00Z');
const HOUR = 60 * 60 * 1000;

describe('ago', () => {
	it('says the largest whole unit', () => {
		expect(ago(null, NOW)).toBe('Never');
		expect(ago(NOW - 30_000, NOW)).toBe('just now');
		expect(ago(NOW - 5 * 60_000, NOW)).toBe('5 minutes ago');
		expect(ago(NOW - 3 * HOUR, NOW)).toBe('3 hours ago');
		expect(ago(NOW - 49 * HOUR, NOW)).toBe('2 days ago');
		expect(ago(NOW - 49 * HOUR, NOW, true)).toBe('2d ago');
		expect(ago(NOW - 400 * 24 * HOUR, NOW)).toBe('1 year ago');
	});
});
