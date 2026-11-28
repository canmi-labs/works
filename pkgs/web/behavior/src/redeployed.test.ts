// A module a deploy took away, met by a whole load once and never reported.
import { beforeEach, expect, it, vi } from 'vitest';

const assign = vi.fn();
const moving = { to: null as { url: URL } | null };
vi.mock('$app/state', () => ({ navigating: moving }));

const { record } = await import('@canmi/kit/behavior/state');
/** The tab's sitting record a reload guard is kept in. */
const tab = record('state', []);
const TARGET = new URL('https://example.com/organizations');
const GONE = new TypeError(
	'Failed to fetch dynamically imported module: https://example.com/_app/immutable/nodes/10.js',
);

/** The module afresh, its `stale` mark unset, over a fresh tab. */
async function fresh() {
	vi.resetModules();
	const held = new Map<string, string>();
	vi.stubGlobal('sessionStorage', {
		getItem: (key: string) => held.get(key) ?? null,
		setItem: (key: string, value: string) => held.set(key, value),
	});
	vi.stubGlobal('location', { origin: TARGET.origin, href: TARGET.href, assign });
	return import('./redeployed.ts');
}

beforeEach(() => {
	moving.to = null;
	assign.mockClear();
});

it('knows each browser’s words for a missing module, and nothing else', async () => {
	const { missingModule } = await fresh();
	expect(missingModule(GONE)).toBe(true);
	expect(missingModule(new TypeError('Importing a module script failed.'))).toBe(true);
	expect(missingModule(new Error('error loading dynamically imported module: x'))).toBe(true);
	expect(missingModule(new Error('Cannot read properties of undefined'))).toBe(false);
});

it('takes a move under way whole, once, and tells a second miss for it', async () => {
	const { redeployed } = await fresh();
	moving.to = { url: TARGET };
	expect(redeployed(GONE, TARGET, tab)).toBe(true);
	expect(assign).toHaveBeenCalledWith(TARGET.href);
	expect(redeployed(GONE, TARGET, tab)).toBe(false);
	expect(assign).toHaveBeenCalledTimes(1);
});

it('marks a hover’s miss, so the next move on this host is taken whole', async () => {
	const { redeployed, wholeIfStale } = await fresh();
	const cancel = vi.fn();
	wholeIfStale(TARGET, cancel);
	expect(cancel).not.toHaveBeenCalled();
	expect(redeployed(GONE, TARGET, tab)).toBe(true);
	expect(assign).not.toHaveBeenCalled();
	wholeIfStale(TARGET, cancel);
	expect(cancel).toHaveBeenCalled();
	expect(assign).toHaveBeenCalledWith(TARGET.href);
});

it('leaves any other error to be reported', async () => {
	const { redeployed } = await fresh();
	expect(redeployed(new Error('boom'), TARGET, tab)).toBe(false);
	expect(assign).not.toHaveBeenCalled();
});

it('loads a start missing a module whole once, holding its report, then tells a second', async () => {
	const { startMissed, leftFor } = await fresh();
	expect(leftFor(GONE)).toBe(false);
	expect(startMissed(GONE, tab)).toBe(true);
	expect(assign).toHaveBeenCalledWith(TARGET.href);
	expect(leftFor(GONE)).toBe(true);
	expect(leftFor(new Error('boom'))).toBe(false);
	expect(startMissed(GONE, tab)).toBe(false);
	expect(assign).toHaveBeenCalledTimes(1);
});

it('leaves a start failing for any other reason to be reported', async () => {
	const { startMissed, leftFor } = await fresh();
	expect(startMissed(new Error('boom'), tab)).toBe(false);
	expect(leftFor(GONE)).toBe(false);
	expect(assign).not.toHaveBeenCalled();
});
