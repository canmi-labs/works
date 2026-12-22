// A reload of a page reading live facets, held until its kept answers are drawn.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { record } from '@canmi/kit/behavior/state';
import { keepLocalIn } from '@canmi/kit/state/kept';
import { fillDrawn, HOLD, holdScript, LACKING, LIVE_PATHS, readsLive, SERVED } from './hold.ts';
import { paramsKey } from './kept.ts';

const reader = record('state', []);
keepLocalIn(reader);

/** A page at `path` whose storage holds `items`, its root's marks kept, served or lacking asks. */
function pageAt(path: string, items: Record<string, string>, drawn: boolean | string = false) {
	const marks = new Map<string, string>(
		drawn === true ? [[SERVED, '']] : typeof drawn === 'string' ? [[LACKING, drawn]] : [],
	);
	const root = {
		hasAttribute: (name: string) => marks.has(name),
		getAttribute: (name: string) => marks.get(name) ?? null,
		setAttribute: (name: string, value: string) => marks.set(name, value),
		removeAttribute: (name: string) => marks.delete(name),
	};
	const storage = {
		getItem: (key: string) => items[key] ?? null,
		setItem: (key: string, value: string) => (items[key] = value),
	};
	vi.stubGlobal('localStorage', storage);
	vi.stubGlobal('location', { pathname: path });
	return { marks, root, storage };
}

const run = (root: object, storage: object, path: string) =>
	new Function('document', 'localStorage', 'location', 'setTimeout', holdScript('cache'))(
		{ documentElement: root },
		storage,
		{ pathname: path },
		() => {},
	);

afterEach(() => vi.unstubAllGlobals());

describe('the hold', () => {
	const CACHE = JSON.stringify({ clientState: { queries: [{}] } });

	it('holds a page that read a live facet before, where the cache on disk holds answers', () => {
		const { marks, root, storage } = pageAt('/zones', {
			state: JSON.stringify({ version: 1, [LIVE_PATHS]: ['/zones'] }),
			cache: CACHE,
		});
		run(root, storage, '/zones');
		expect(marks.has(HOLD)).toBe(true);
	});

	it('holds nothing served whole, nothing never read live, and nothing with no cache', () => {
		const state = JSON.stringify({ version: 1, [LIVE_PATHS]: ['/zones'] });
		const served = pageAt('/zones', { state, cache: CACHE }, true);
		run(served.root, served.storage, '/zones');
		expect(served.marks.has(HOLD)).toBe(false);
		const other = pageAt('/other', { state, cache: CACHE });
		run(other.root, other.storage, '/other');
		expect(other.marks.has(HOLD)).toBe(false);
		const empty = pageAt('/zones', { state });
		run(empty.root, empty.storage, '/zones');
		expect(empty.marks.has(HOLD)).toBe(false);
	});

	it('holds a page that lacked a part only where the disk holds an answer for it', () => {
		const state = JSON.stringify({ version: 1, [LIVE_PATHS]: ['/zones'] });
		const parameters = { tenant: 'sample', kind: 'zone' };
		const cache = JSON.stringify({
			clientState: { queries: [{ queryKey: ['items', 'scope', parameters] }] },
		});
		const held = pageAt(
			'/zones',
			{ state, cache },
			JSON.stringify([['items', paramsKey(parameters)]]),
		);
		run(held.root, held.storage, '/zones');
		expect(held.marks.has(HOLD)).toBe(true);
		const other = paramsKey({ tenant: 'other', kind: 'zone' });
		const missed = pageAt('/zones', { state, cache }, JSON.stringify([['items', other]]));
		run(missed.root, missed.storage, '/zones');
		expect(missed.marks.has(HOLD)).toBe(false);
	});

	it('marks a document the server drew whole, and one it did not with what it lacked', () => {
		expect(fillDrawn('<html lang="en">', [])).toBe(`<html ${SERVED} lang="en">`);
		expect(fillDrawn('<html lang="en">', [['items', '{"a":"&"}']])).toBe(
			`<html ${LACKING}="[[&quot;items&quot;,&quot;{\\&quot;a\\&quot;:\\&quot;&amp;\\&quot;}&quot;]]" lang="en">`,
		);
	});

	it('keeps the paths that read a live facet, newest first, once each', () => {
		const items: Record<string, string> = {};
		pageAt('/a', items);
		readsLive();
		readsLive('/b');
		readsLive('/a');
		expect(JSON.parse(items.state!)[LIVE_PATHS]).toEqual(['/a', '/b']);
	});
});
