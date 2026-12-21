/**
 * A live facet a load hands on unread by the server, so no server render waits past the database.
 * The server draws the answer it kept, ../../api/src/kept.ts, carried into the page so the browser
 * hydrates on it, and the browser draws the answer kept on disk where the server kept none, a
 * reload held unseen by ../../api/src/hold.ts until it is drawn, then reads it again behind where
 * it is due. On a navigation it waits up to `LIVE_WAIT_MS` for a read where nothing is cached.
 */
import { browser } from '$app/env';
import { hashKey } from '@tanstack/query-core';
import { createSubscriber } from 'svelte/reactivity';
import type { Envelope } from '@canmi/response';
import type {
	AnswerOf,
	FacetNameOf,
	Facets,
	LiveFacetName,
	ParametersOf,
} from '../../api/src/contract.ts';
import { readsLive } from '../../api/src/hold.ts';
import { keptAddress, paramsKey, type Kept, type KeptAsk } from '../../api/src/kept.ts';
import { documentStart } from '../../api/src/reload.ts';
import { keyOf, pageOf, Refusal, type Asked, type LoadEvent, type Refused } from './ask.ts';
import { client } from './cache.ts';
import { isHydrated, isOpen, opening } from './gate.svelte.ts';

/**
 * How long a navigation waits on a live answer nothing cached holds before the page appears with
 * what is in, the one place the author's threshold is set. The server never waits on one.
 */
export const LIVE_WAIT_MS = 300;

/** Settles undefined once `ms` have passed, or with what `promise` settles first. */
async function within<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<undefined>((resolve) => {
		timer = setTimeout(() => resolve(undefined), ms);
	});
	try {
		return await Promise.race([promise, late]);
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Where a live facet stands. `waiting` has nothing to show yet, `cached` shows an answer read
 * before this document and not due, `refreshing` shows one while a fresh one is read, and
 * `settled` shows one read in this document, or a refusal with nothing to show.
 */
export type LiveState = 'waiting' | 'cached' | 'refreshing' | 'settled';

/** A live facet as a page reads it, each field read as state. */
export interface Live<T> {
	readonly state: LiveState;
	readonly data: T | undefined;
	/** Why the last read was refused, beside the answer still shown where one is. */
	readonly refusal: Refused<string> | undefined;
}

/** What is drawn of a read not in, on the server and until the page hydrated. */
const WAITING: Live<never> = { state: 'waiting', data: undefined, refusal: undefined };

/** An answer the server kept, as the page reads it, and when it was read. */
type Served<T> = { at: number; data: T };

/** The asks one load makes before it next waits, read at once, by the load's `fetch`. */
const batches = new WeakMap<typeof fetch, { asks: KeptAsk[]; kept: Promise<Kept[]> }>();

/** Reads what the server kept for `asks`, none of it where the read fails. */
async function keptOf(using: typeof fetch, address: string): Promise<Kept[]> {
	try {
		const response = await using(address);
		if (!response.ok) return [];
		const kept: unknown = await response.json();
		return Array.isArray(kept) ? (kept as Kept[]) : [];
	} catch {
		return [];
	}
}

/**
 * What the server kept of `name` asked with `parameters`, one read for every live part the load
 * asks before it next waits, answered on the server and carried into the page for the browser.
 */
function servedOf<T>(
	camel: (value: unknown) => unknown,
	event: LoadEvent,
	name: string,
	parameters: unknown,
	place: (asks: readonly KeptAsk[]) => string,
): Promise<Served<T> | undefined> {
	let batch = batches.get(event.fetch);
	if (!batch) {
		const asks: KeptAsk[] = [];
		const kept = Promise.resolve().then(() => {
			batches.delete(event.fetch);
			return keptOf(event.fetch, place(asks));
		});
		batch = { asks, kept };
		batches.set(event.fetch, batch);
	}
	const at = batch.asks.push([name, paramsKey(parameters as object)]) - 1;
	return batch.kept.then((kept) => {
		const one = kept[at];
		return one ? { at: one.at, data: camel(one.data) as T } : undefined;
	});
}

/** One live facet asked with its parameters, read through the browser's cache. */
class Reading<T> implements Live<T> {
	readonly #key: readonly unknown[];
	readonly #hash: string;
	readonly #served: Served<T> | undefined;
	readonly #read: (signal: AbortSignal) => Promise<T>;
	readonly #due: (at: number) => boolean;
	readonly #lost: Refused<string>;
	readonly #subscribe = createSubscriber((update) =>
		client.getQueryCache().subscribe(({ query }) => {
			if (query.queryHash === this.#hash) update();
		}),
	);

	constructor(
		key: readonly unknown[],
		read: (signal: AbortSignal) => Promise<T>,
		due: (at: number) => boolean,
		lost: Refused<string>,
		served?: Served<T>,
	) {
		this.#lost = lost;
		this.#key = key;
		this.#hash = hashKey(key);
		this.#read = read;
		this.#due = due;
		this.#served = served;
		// What the server drew stands in the cache, where the disk holds nothing newer.
		const cached = client.getQueryState(key);
		if (served && (cached?.data === undefined || cached.dataUpdatedAt < served.at)) {
			client.setQueryData(key, served.data, { updatedAt: served.at });
		}
		void opening.then(() => this.refresh());
	}

	/**
	 * Waits up to `ms` for an answer where nothing is cached, a cached one answering at once and
	 * read again behind where it is due.
	 */
	async settle(ms: number): Promise<void> {
		if (client.getQueryState(this.#key)?.data !== undefined) {
			this.refresh();
			return;
		}
		const reading = client
			.fetchQuery({
				queryKey: this.#key,
				queryFn: ({ signal }) => this.#read(signal),
				staleTime: 0,
			})
			.catch(() => undefined);
		await within(reading, ms);
	}

	/**
	 * Reads it again where nothing is cached, what is cached is due, or a change marked it out of
	 * date, one read at a time.
	 */
	refresh(): void {
		const state = client.getQueryState(this.#key);
		if (state?.fetchStatus === 'fetching') return;
		const kept = state?.data !== undefined && !state.isInvalidated;
		if (kept && !this.#due(state.dataUpdatedAt)) return;
		void client
			.fetchQuery({
				queryKey: this.#key,
				queryFn: ({ signal }) => this.#read(signal),
				staleTime: 0,
			})
			.catch(() => {
				// A refusal stays in the cache's state, where `refusal` reads it.
			});
	}

	get #state() {
		this.#subscribe();
		return isOpen() ? client.getQueryState<T, Error>(this.#key) : undefined;
	}

	get data(): T | undefined {
		if (!isOpen()) return this.#served?.data;
		return this.#state?.data;
	}

	get refusal(): Refused<string> | undefined {
		const error = this.#state?.error;
		if (!error) return undefined;
		if (error instanceof Refusal) return error.asked;
		return this.#lost;
	}

	get state(): LiveState {
		const state = this.#state;
		if (!isOpen()) return this.#served ? 'cached' : 'waiting';
		if (!state) return 'waiting';
		if (state.fetchStatus === 'fetching')
			return state.data === undefined ? 'waiting' : 'refreshing';
		if (state.data === undefined) return state.error ? 'settled' : 'waiting';
		return state.dataUpdatedAt >= documentStart() ? 'settled' : 'cached';
	}
}

/** What a reader of live facets is made of. */
export interface LiveContext<F extends Facets, K extends string> {
	envelope: Envelope<K>;
	lost: Refused<K>;
	due: (name: string, at: number, page?: { pathname: string; search: string }) => boolean;
	request: <N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		using: typeof fetch,
		signal?: AbortSignal,
		scope?: string,
	) => Promise<Asked<AnswerOf<F[N]>, K>>;
	/** The scope a page's path asks under, as the asker reads it. */
	scopeOf: (pathname: string | undefined) => string;
	/** `address` carrying `scope`, as the asker writes it. */
	scoped: (address: string, scope: string) => string;
}

/** The ways a load hands on the live facets of `context`. */
export function liverOf<F extends Facets, K extends string>(context: LiveContext<F, K>) {
	const { envelope, lost, due, request, scopeOf, scoped } = context;

	/**
	 * `name` handed on by a universal load, marked so a change runs the load again. The server asks
	 * no service, and draws the answer it kept, cached, or where it kept none, waiting. While the
	 * page hydrates the browser draws what the server drew, carried in the page, and the cache once
	 * the disk is read back. Once hydrated the cache answers at once, and a read with nothing cached
	 * is waited on up to the threshold.
	 */
	async function live<N extends LiveFacetName<F>>(
		event: LoadEvent,
		name: N,
		parameters: ParametersOf<F[N]>,
	): Promise<Live<AnswerOf<F[N]>>> {
		type T = AnswerOf<F[N]>;
		event.depends(`api:${name}`);
		const hydrated = browser && isHydrated();
		const scope = scopeOf(pageOf(event)?.pathname);
		const serving = hydrated
			? undefined
			: servedOf<T>(envelope.camelKeys, event, name, parameters, (asks) =>
					scoped(keptAddress(asks), scope),
				);
		if (!browser) {
			const served = await serving;
			return served ? { state: 'cached', data: served.data, refusal: undefined } : WAITING;
		}
		const page = pageOf(event);
		readsLive(page?.pathname);
		const reading = new Reading<T>(
			keyOf(name, parameters, scope),
			async (signal) => {
				const asked = await request(name, parameters, fetch, signal, scope);
				if (!asked.ok) throw new Refusal(asked);
				return asked.data;
			},
			(at) => due(name, at, page),
			lost,
			await serving,
		);
		if (hydrated) await reading.settle(LIVE_WAIT_MS);
		return reading;
	}

	return { live };
}

/** Each of `reads` under its key, all read at once, so a load waits the threshold once. */
export async function keyed<T>(
	reads: readonly (readonly [string, Promise<Live<T>>])[],
): Promise<Record<string, Live<T>>> {
	return Object.fromEntries(
		await Promise.all(reads.map(async ([key, read]) => [key, await read] as const)),
	);
}
