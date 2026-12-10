// A kept read answered from the store until its end or its drop, read again after either.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetReads, keptRead } from './reads.ts';

const READS = { store: 'session', seconds: 60 };

/** A Cache API holding responses by address, as the runtime's does. */
function storeOf(): Map<string, Response> {
	const held = new Map<string, Response>();
	const cache = {
		match: async (at: string) => held.get(at)?.clone(),
		put: async (at: string, response: Response) => void held.set(at, response),
		delete: async (at: string) => held.delete(at),
	};
	vi.stubGlobal('caches', { open: async () => cache });
	return held;
}

describe('keptRead', () => {
	beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it('reads once and answers from the store after', async () => {
		storeOf();
		const read = vi.fn(async () => ({ name: 'example' }));
		expect(await keptRead(READS, 'a', read)).toEqual({ name: 'example' });
		expect(await keptRead(READS, 'a', read)).toEqual({ name: 'example' });
		expect(read).toHaveBeenCalledTimes(1);
	});

	it('never answers a value past its end', async () => {
		storeOf();
		const read = vi.fn(async () => ({ expires: Date.now() + 10 }));
		await keptRead(READS, 'a', read, (value) => value.expires);
		vi.advanceTimersByTime(20);
		await keptRead(READS, 'a', read, (value) => value.expires);
		expect(read).toHaveBeenCalledTimes(2);
	});

	it('keeps nothing where it read nothing, and reads again once dropped', async () => {
		const held = storeOf();
		await keptRead(READS, 'none', async () => undefined);
		expect(held.size).toBe(0);
		const read = vi.fn(async () => 1);
		await keptRead(READS, 'a', read);
		await forgetReads(READS, ['a']);
		await keptRead(READS, 'a', read);
		expect(read).toHaveBeenCalledTimes(2);
	});

	it('reads straight through where the runtime has no store', async () => {
		const read = vi.fn(async () => 1);
		expect(await keptRead(READS, 'a', read)).toBe(1);
		expect(await keptRead(READS, 'a', read)).toBe(1);
		expect(read).toHaveBeenCalledTimes(2);
	});
});
