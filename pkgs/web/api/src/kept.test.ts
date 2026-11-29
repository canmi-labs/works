// What the server keeps of live answers, named and asked for.
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ dev: true }));
const { asksOf, KEPT_ADDRESS, keptAddress, keptOnServer, paramsKey } = await import('./kept.ts');

const FACETS = {
	zones: { source: 'live', persist: true },
	usage: { source: 'live', persist: false },
	profile: { source: 'database', persist: true },
} as never;

describe('kept', () => {
	it('keeps the answers of a live facet that persists alone', () => {
		expect(keptOnServer(FACETS, 'zones')).toBe(true);
		expect(keptOnServer(FACETS, 'usage')).toBe(false);
		expect(keptOnServer(FACETS, 'profile')).toBe(false);
		expect(keptOnServer(FACETS, 'nowhere')).toBe(false);
	});

	it('writes parameters as one text, its names in order and its values as a query carries them', () => {
		expect(paramsKey({ b: 2, a: 'x', c: undefined })).toBe('{"a":"x","b":"2"}');
	});

	it('asks every kept answer at one address, and reads the asks back', () => {
		const asks = [
			['zones', '{}'],
			['usage', '{"a":"1"}'],
		] as const;
		const address = keptAddress(asks);
		expect(address.startsWith(`${KEPT_ADDRESS}?asks=`)).toBe(true);
		expect(asksOf(new URL(address, 'https://example.com').searchParams)).toEqual(asks);
		expect(asksOf(new URLSearchParams('asks=nonsense'))).toEqual([]);
		expect(asksOf(new URLSearchParams(`asks=${encodeURIComponent('[["x"],[1,2]]')}`))).toEqual([]);
	});
});
