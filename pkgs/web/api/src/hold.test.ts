// A reload of a page reading live facets, held until its kept answers are drawn.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { record } from '@canmi/kit/behavior/state';
import { keepLocalIn } from '@canmi/kit/state/kept';
import { fillServed, HOLD, holdScript, LIVE_PATHS, readsLive, SERVED } from './hold.ts';

const reader = record('state', []);
keepLocalIn(reader);

/** A page at `path` whose storage holds `items`, its root's marks kept. */
function pageAt(path: string, items: Record<string, string>, served = false) {
	const marks = new Set<string>(served ? [SERVED] : []);
	const root = {
		hasAttribute: (name: string) => marks.has(name),
		setAttribute: (name: string) => marks.add(name),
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

	it('marks a document the server drew whole', () => {
		expect(fillServed('<html lang="en">', true)).toBe(`<html ${SERVED} lang="en">`);
		expect(fillServed('<html lang="en">', false)).toBe('<html lang="en">');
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
