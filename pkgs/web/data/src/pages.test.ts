// A page kept by its build, its epoch and what it read, and what counts as a change.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepable, pagesOf } from './pages.ts';

/** An app's epochs held in memory. */
function memory() {
	let epoch = 0;
	return { read: async () => epoch, bump: async () => (epoch += 1) };
}

const pages = pagesOf({ session: 'session', epochs: memory(), changing: new Set(['/callback']) });
const ASKED = { session: 'a1', host: 'example.com', path: '/', cookies: [] };

afterEach(() => vi.unstubAllGlobals());

describe('pageAt', () => {
	it('writes the build and the epoch plain and the rest as one BLAKE3', () => {
		expect(pages.pageAt('7', 3, ASKED)).toMatch(/^https:\/\/html\.cache\/v7\/e3\/[0-9a-f]{64}$/);
	});

	it('reads the cookies in any order alike, and leaves the session’s token out', () => {
		const one = [
			{ name: 'theme', value: 'dark' },
			{ name: 'session', value: 'token' },
			{ name: 'zone', value: 'UTC' },
		];
		const other = [
			{ name: 'zone', value: 'UTC' },
			{ name: 'theme', value: 'dark' },
		];
		expect(pages.pageAt('7', 3, { ...ASKED, cookies: one })).toBe(
			pages.pageAt('7', 3, { ...ASKED, cookies: other }),
		);
	});

	it('keeps apart every ask differing in one part', () => {
		const at = pages.pageAt('7', 3, ASKED);
		expect(pages.pageAt('7', 4, ASKED)).not.toBe(at);
		expect(pages.pageAt('7', 3, { ...ASKED, session: 'b2' })).not.toBe(at);
		expect(pages.pageAt('7', 3, { ...ASKED, path: '/a' })).not.toBe(at);
	});
});

describe('keepable', () => {
	const page = (init: ResponseInit) =>
		new Response('<p>', {
			status: 200,
			...init,
			headers: { 'content-type': 'text/html', ...init.headers },
		});

	it('keeps a page drawn whole alone', () => {
		expect(keepable(page({}))).toBe(true);
		expect(keepable(page({ status: 404 }))).toBe(false);
		expect(keepable(page({ headers: { 'set-cookie': 'a=1' } }))).toBe(false);
		expect(keepable(page({ headers: { 'cache-control': 'no-store' } }))).toBe(false);
		expect(keepable(new Response('{}', { headers: { 'content-type': 'application/json' } }))).toBe(
			false,
		);
	});
});

describe('changes', () => {
	it('counts every answered command and a changing route’s read, never a refusal', () => {
		expect(pages.changes('POST', '/api/names', null, 200)).toBe(true);
		expect(pages.changes('POST', '/api/names', null, 403)).toBe(false);
		expect(pages.changes('GET', '/callback', '/callback', 302)).toBe(true);
		expect(pages.changes('GET', '/', '/', 200)).toBe(false);
	});
});

describe('the epoch', () => {
	it('reads 0 before any change, and one more after each', async () => {
		const own = pagesOf({ session: 's', epochs: memory(), changing: new Set() });
		expect(await own.epochOf()).toBe(0);
		expect(await own.bumpEpoch()).toBe(1);
		expect(await own.bumpEpoch()).toBe(2);
	});
});
