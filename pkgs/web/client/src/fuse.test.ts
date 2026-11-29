// A fuse on each address, blown by a loop and said once.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { admits, FUSE_ASKS, FUSE_WINDOW_MS, mendFuses, reportFusesTo } from './fuse.ts';

const said = vi.fn();
reportFusesTo(said);
beforeEach(() => {
	mendFuses();
	said.mockClear();
});

describe('the fuse', () => {
	it('admits an address up to its asks in a window, then blows and says so once', () => {
		for (let at = 0; at < FUSE_ASKS; at++) expect(admits('/api/zones?a=1', at)).toBe(true);
		expect(admits('/api/zones?a=2', FUSE_ASKS)).toBe(false);
		expect(admits('/api/zones', FUSE_ASKS + 1)).toBe(false);
		expect(said).toHaveBeenCalledTimes(1);
		expect(admits('/api/other', FUSE_ASKS)).toBe(true);
	});

	it('counts the window alone, and is whole again once mended', () => {
		for (let at = 0; at < FUSE_ASKS * 2; at++) {
			expect(admits('/api/slow', at * (FUSE_WINDOW_MS / FUSE_ASKS) * 1.1)).toBe(true);
		}
		mendFuses();
		expect(admits('/api/slow', 0)).toBe(true);
	});
});
