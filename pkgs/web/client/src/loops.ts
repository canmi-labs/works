/**
 * What an app's test runs its loads in to hold that no read brings on another: answers that change
 * at every read, and a stand-in for SvelteKit running a load again on each key it depends on.
 * Moved from the console, spec/web/api.md.
 */
import type { QueryClient } from '@tanstack/query-core';
import type { LoadEvent } from './ask.ts';

/** How many runs of a load one navigation may come to before it counts as a loop. */
export const STEP_CAP = 50;

/** Every ask of `/api/` answered with what no read before it answered, the asks counted. */
export function changingFetch(): { fetch: typeof fetch; reads: () => number } {
	let reads = 0;
	const answer = async (address: RequestInfo | URL) => {
		if (!String(address).startsWith('/api/')) return Response.json([]);
		reads += 1;
		return Response.json({ status: 'success', data: { read: reads } });
	};
	return { fetch: answer as typeof fetch, reads: () => reads };
}

/** Lets every timer and promise under way settle. */
export async function idle(): Promise<void> {
	for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0));
}

export type Load = (event: LoadEvent & Record<string, unknown>) => unknown;

/**
 * A stand-in for SvelteKit, its `invalidate` running a load again on each key it depends on, the
 * runs counted; the app's test puts `invalidate` in place of `$app/navigation`'s.
 */
export function kitStandIn() {
	const loads = new Map<() => Promise<unknown>, Set<string>>();
	let steps = 0;
	const step = async (run: () => Promise<unknown>) => {
		steps += 1;
		if (steps <= STEP_CAP) await run().catch(() => undefined);
	};
	return {
		get steps() {
			return steps;
		},
		async invalidate(key: unknown): Promise<void> {
			for (const [run, keys] of loads) if (keys.has(String(key))) await step(run);
		},
		/** Runs `load` as a move to its page would, and every run it brings on, until all settle. */
		async navigate(load: Load): Promise<Set<string>> {
			const keys = new Set<string>();
			const event = {
				fetch: globalThis.fetch,
				depends: (...marked: string[]) => marked.forEach((key) => keys.add(key)),
				url: new URL('https://example.com/'),
				params: new Proxy({}, { get: () => 'example' }),
				parent: async () => ({}),
				untrack: <T>(read: () => T) => read(),
				route: { id: null },
				setHeaders: () => {},
			};
			const run = async () => load(event as never);
			loads.set(run, keys);
			await step(run);
			await idle();
			loads.delete(run);
			return keys;
		},
	};
}

/** Marks every answer `client` holds as read long ago. */
export function age(client: QueryClient): void {
	for (const query of client.getQueryCache().getAll()) query.setState({ dataUpdatedAt: 0 });
}

const MINUTE = 60 * 1000;

/**
 * The states of `client`'s cache a facet may be asked in, each set before the move, `reloaded`
 * telling the app's stand-in of the document that the page was just loaded again.
 */
export function cacheStates(
	client: QueryClient,
	reloaded: (at: number) => void,
): Record<string, (name: string) => void> {
	return {
		empty: () => {},
		young: (name) => client.setQueryData([name, {}], { read: 0 }, { updatedAt: Date.now() }),
		stale: (name) => client.setQueryData([name, {}], { read: 0 }, { updatedAt: 0 }),
		reloaded: (name) => {
			reloaded(Date.now());
			client.setQueryData([name, {}], { read: 0 }, { updatedAt: Date.now() - MINUTE });
		},
	};
}
