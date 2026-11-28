// A record kept in the browser, migrated through its steps, and never trusted beyond its shape.
import { describe, expect, it } from 'vitest';
import { record, type Store } from '../src/state.ts';

/** A storage area as a plain map, its last write readable. */
function storeOf(initial?: unknown): Store & { raw: () => string | undefined } {
	const held = new Map<string, string>();
	if (initial !== undefined)
		held.set('state', typeof initial === 'string' ? initial : JSON.stringify(initial));
	return {
		getItem: (key) => held.get(key) ?? null,
		setItem: (key, value) => void held.set(key, value),
		raw: () => held.get('state'),
	};
}

describe('record', () => {
	it('hands back the fallback where nothing is kept, and what was kept after', () => {
		const state = record('state', []);
		const store = storeOf();
		expect(state.recall(store, 'sign-in.provider', '')).toBe('');
		state.remember(store, 'sign-in.provider', 'GoogleOAuth');
		expect(state.recall(store, 'sign-in.provider', '')).toBe('GoogleOAuth');
		expect(JSON.parse(store.raw() ?? '')).toEqual({
			version: 1,
			'sign-in.provider': 'GoogleOAuth',
		});
	});

	it('hands back the fallback where the kept value is another kind of thing', () => {
		const state = record('state', []);
		const store = storeOf({ version: 1, list: null, map: [], count: '3' });
		expect(state.recall(store, 'list', [] as string[])).toEqual([]);
		expect(state.recall(store, 'map', { a: 1 })).toEqual({ a: 1 });
		expect(state.recall(store, 'count', 0)).toBe(0);
	});

	it('carries an older record through each step, dropping a key whose step fails or answers none', () => {
		const state = record('state', [
			{ theme: (value) => (value === 'night' ? 'dark' : value), gone: () => undefined },
			{
				theme: (value) => `${String(value)}!`,
				broken: () => {
					throw new Error('cannot');
				},
			},
		]);
		const store = storeOf({ version: 1, theme: 'night', gone: 1, broken: 2, kept: 3 });
		expect(state.recall(store, 'theme', '')).toBe('dark!');
		expect(state.recall(store, 'gone', 0)).toBe(0);
		expect(state.recall(store, 'broken', 0)).toBe(0);
		expect(state.recall(store, 'kept', 0)).toBe(3);
	});

	it('leaves a newer record as it is, reading the keys it knows', () => {
		const state = record('state', []);
		const store = storeOf({ version: 5, theme: 'dark' });
		expect(state.recall(store, 'theme', '')).toBe('dark');
		state.remember(store, 'other', 1);
		expect(JSON.parse(store.raw() ?? '').version).toBe(5);
	});

	it('starts again from what is not a record', () => {
		const state = record('state', []);
		for (const raw of ['not json', '[]', 'null', '{"version":0,"a":1}', '{"version":"1","a":1}']) {
			expect(state.recall(storeOf(raw), 'a', 'none')).toBe('none');
		}
	});

	it('forgets one key and leaves the rest', () => {
		const state = record('state', []);
		const store = storeOf({ version: 1, a: 1, b: 2 });
		state.forget(store, 'a');
		expect(JSON.parse(store.raw() ?? '')).toEqual({ version: 1, b: 2 });
	});

	it('keeps quiet where storage refuses', () => {
		const state = record('state', []);
		const refusing: Store = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('full');
			},
		};
		expect(state.recall(refusing, 'a', 'none')).toBe('none');
		expect(() => state.remember(refusing, 'a', 1)).not.toThrow();
	});
});
