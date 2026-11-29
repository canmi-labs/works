/**
 * The browser's one cache of facet answers, TanStack Query's, kept on disk under the app's key in
 * `localStorage` for three days, each answer fresh for as long as its facet declares. See
 * spec/web/api.md, "A facet's answer is cached as it declares".
 */
import { QueryClient } from '@tanstack/query-core';
import { persistQueryClient, persistQueryClientSave } from '@tanstack/query-persist-client-core';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { Facets } from '../../api/src/contract.ts';
import { documentStart, reloadedAt } from '../../api/src/reload.ts';
import { restoredNow } from './gate.svelte.ts';

/** How long an answer is kept, in memory and on disk, worth showing while a fresh one is read. */
export const KEPT = 3 * 24 * 60 * 60 * 1000;
/** The form answers are kept in, raised as it moves so a cache in an older one is dropped. */
export const CACHE_FORM = 3;

/** The browser's one client; a universal load reaches it without a component's context. */
export const client = new QueryClient({
	defaultOptions: { queries: { gcTime: KEPT, retry: false } },
});

/** The cache of `facets`, kept on disk under `key`. */
export function cacheOf(facets: Facets, key: string) {
	/**
	 * Whether an answer of `name` read at `at` is read again, once older than its facet keeps it
	 * fresh, and on a reload where the reloaded page asks it, however young, once read before it.
	 */
	const due = (name: string, at: number, page?: { pathname: string; search: string }): boolean =>
		Date.now() - at >= facets[name]!.fresh || (at < documentStart() && reloadedAt(page));

	let stop: (() => void) | undefined;

	/**
	 * Keeps the cache on disk for `owner`, the person signed in, none keeping nothing. A cache kept
	 * for another, or in an older form, is dropped whole rather than shown, and an answer its facet
	 * keeps off disk is never written. The cache counts as read back once it was, or nothing is kept.
	 */
	function keep(owner: number | undefined): void {
		stop?.();
		stop = undefined;
		let storage: Storage | undefined;
		try {
			storage = localStorage;
		} catch {
			// Storage the reader has turned off keeps nothing, and the cache lives in memory alone.
		}
		if (owner === undefined || !storage) {
			restoredNow();
			return;
		}
		const options = {
			queryClient: client,
			persister: createSyncStoragePersister({ storage, key }),
			maxAge: KEPT,
			buster: `${CACHE_FORM}.${owner}`,
			dehydrateOptions: {
				shouldDehydrateQuery: (query: {
					state: { status: string };
					queryKey: readonly unknown[];
				}) =>
					query.state.status === 'success' && facets[query.queryKey[0] as string]?.persist === true,
				shouldDehydrateMutation: () => false,
			},
		};
		const [unsubscribe, restored] = persistQueryClient(options);
		stop = unsubscribe;
		// What the first paint was drawn from came in before the cache was watched, so it is kept now.
		void restored.then(() => persistQueryClientSave(options)).finally(restoredNow);
	}

	/** Forgets every answer, in memory and on disk, as signing out and clearing the browser do. */
	function forget(): void {
		client.clear();
		try {
			localStorage.removeItem(key);
		} catch {
			// Storage the reader has turned off holds nothing to forget.
		}
	}

	return { due, keep, forget };
}
