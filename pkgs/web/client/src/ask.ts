/**
 * A facet asked from a page, on the page's own origin, by `ask` from a component, and by `asked`
 * from a universal load, which reads the browser's cache first as the facet declares and marks the
 * load `api:<name>` so a change asks it again. On the server and while the page hydrates it asks
 * through the load's own `fetch`, answered in place for the first paint and carried in the page. A
 * live facet is never waited on, and a load hands it on by `live` of ./live.ts.
 */
import { browser, dev } from '$app/env';
import { invalidate } from '$app/navigation';
import type { ApiResponse, Envelope } from '@canmi/response';
import {
	addressOf,
	NO_SUCH_ROUTE,
	PREFIX,
	type AnswerOf,
	type DatabaseFacetName,
	type FacetNameOf,
	type Facets,
	type ParametersOf,
} from '../../api/src/contract.ts';
import { client } from './cache.ts';
import { admits } from './fuse.ts';
import { isHydrated } from './gate.svelte.ts';

/** How long a server render may wait on one facet before development names it. */
export const SLOW_RENDER_MS = 200;

/** What a load is handed, its address read untracked so asking moves with no address. */
export interface LoadEvent {
	fetch: typeof fetch;
	depends: (...keys: `${string}:${string}`[]) => void;
	url?: URL;
	untrack?: <T>(read: () => T) => T;
}

/** The page `event` loads, none where it says nothing of it. */
export const pageOf = (event: LoadEvent): URL | undefined => event.untrack?.(() => event.url);

/** A refusal: its code and the words it was said in. */
export type Refused<K extends string> = { ok: false; code: K; message: string };
/** A facet's outcome: what it answered, or the code and the words it was refused in. */
export type Asked<T, K extends string> = { ok: true; data: T } | Refused<K>;

/** A refusal carried through the cache, which knows only answers and errors. */
export class Refusal<K extends string = string> extends Error {
	constructor(readonly asked: Refused<K>) {
		super(asked.message);
	}
}

/**
 * The cache's key for `name` asked with `parameters` under `scope`, the name first so a change can
 * clear it and the scope before the parameters so one scope's answers never stand for another's.
 */
export const keyOf = (name: string, parameters: unknown, scope = '') =>
	[name, scope, parameters] as const;

/** The path of the page open, none where no page is, as on the server. */
export const here = (): string | undefined =>
	typeof location === 'undefined' ? undefined : location.pathname;

/** What an asker of facets is made of, the app's facets, its envelope, and how a read is due. */
export interface AskContext<F extends Facets, K extends string> {
	facets: F;
	envelope: Envelope<K>;
	/** What a read that never reached the server is answered as. */
	lost: Refused<K>;
	due: (name: string, at: number, page?: { pathname: string; search: string }) => boolean;
	/** Told where a read is refused `NO_SUCH_ROUTE`, the page older than the server's contract. */
	outdated?: () => void;
	/** The scope a page's path asks under, `scope` of `ApiOptions`, none where it names none. */
	scopeOf: (pathname: string | undefined) => string;
	/** `address` carrying `scope` as its query's scope parameter, as it is where there is none. */
	scoped: (address: string, scope: string) => string;
}

/** The ways a page asks the facets of `context`. */
export function askerOf<F extends Facets, K extends string>(context: AskContext<F, K>) {
	const { facets, envelope, lost, due, scopeOf, scoped } = context;
	type Answer<N extends FacetNameOf<F>> = AnswerOf<F[N]>;

	/** Names `name` in development where a server render waited on it past `SLOW_RENDER_MS`. */
	function heldSince(name: string, started: number): void {
		const held = Date.now() - started;
		if (browser || !dev || held <= SLOW_RENDER_MS) return;
		console.warn(`facet ${name} held the server render ${held} ms`);
	}

	/** Where `name` is asked with `parameters` under `scope`, its query in snake_case. */
	function addressFor<N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		scope = '',
	): string {
		const snaked = envelope.snakeKeys(parameters) as Record<string, string>;
		const query = new URLSearchParams(snaked).toString();
		return scoped(`${PREFIX}${addressOf(name, facets[name]!)}${query ? `?${query}` : ''}`, scope);
	}

	/** What a facet's response came to, its answer or its refusal, a lost one as `lost`. */
	async function answerOf<T>(response: Promise<Response>): Promise<Asked<T, K>> {
		try {
			const answered = (await (await response).json()) as ApiResponse<T, K>;
			if (answered.status === 'success') {
				return { ok: true, data: envelope.camelKeys(answered.data) as T };
			}
			if (answered.code === NO_SUCH_ROUTE) context.outdated?.();
			return { ok: false, code: answered.code, message: answered.message };
		} catch {
			return lost;
		}
	}

	async function request<N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		using: typeof fetch,
		signal?: AbortSignal,
		scope = '',
	): Promise<Asked<Answer<N>, K>> {
		const address = addressFor(name, parameters, scope);
		if (browser && !admits(address)) return lost;
		return answerOf(using(address, { signal }));
	}

	/** What `name` answers for `parameters`, undefined where unread or cut short. */
	async function ask<N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		signal?: AbortSignal,
	): Promise<Answer<N> | undefined> {
		const asked = await request(name, parameters, fetch, signal, scopeOf(here()));
		return asked.ok ? asked.data : undefined;
	}

	/** Reads `name` fresh into the cache, every other read of it waiting on this one. */
	async function read<N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		scope: string,
	): Promise<Asked<Answer<N>, K>> {
		try {
			const data = await client.fetchQuery({
				queryKey: keyOf(name, parameters, scope),
				queryFn: async ({ signal }) => {
					const asked = await request(name, parameters, fetch, signal, scope);
					if (!asked.ok) throw new Refusal(asked);
					return asked.data;
				},
				staleTime: 0,
			});
			return { ok: true, data };
		} catch (error) {
			if (error instanceof Refusal) return error.asked as Refused<K>;
			return lost;
		}
	}

	/** How many runs of a load a read behind brought on are under way, each standing on the cache. */
	let rerunning = 0;

	/**
	 * `name` asked by a universal load, through the cache, a fresh answer at once, a stale one at
	 * once where the facet tolerates it and `fresh` is not asked, read again behind it, and otherwise
	 * a fresh one waited on. The load is marked so a change or a newer answer runs it again, once.
	 */
	async function asked<N extends DatabaseFacetName<F>>(
		event: LoadEvent,
		name: N,
		parameters: ParametersOf<F[N]>,
		{ fresh = false }: { fresh?: boolean } = {},
	): Promise<Asked<Answer<N>, K>> {
		event.depends(`api:${name}`);
		const scope = scopeOf(pageOf(event)?.pathname);
		const key = keyOf(name, parameters, scope);
		if (!browser || !isHydrated()) {
			const started = Date.now();
			const answer = await request(name, parameters, event.fetch, undefined, scope);
			heldSince(name, started);
			// What the server drew the page from is the freshest answer there is.
			if (browser && answer.ok) client.setQueryData(key, answer.data);
			return answer;
		}
		const cached = client.getQueryData<Answer<N>>(key);
		const at = client.getQueryState(key)?.dataUpdatedAt ?? 0;
		// A run a read behind brought on reads nothing behind, so no read can bring on another.
		if (cached !== undefined && (rerunning > 0 || !due(name, at, pageOf(event)))) {
			return { ok: true, data: cached };
		}
		const tolerant = facets[name]!.tolerant !== false;
		if (cached !== undefined && !fresh && tolerant) {
			// Shown as it stands, and the load run again on what was read where it changed.
			void read(name, parameters, scope).then((answer) => {
				// The cache shares what did not change, so an answer equal to the one shown is the same.
				if (!answer.ok || client.getQueryData(key) === cached) return;
				rerunning += 1;
				void invalidate(`api:${name}`).finally(() => (rerunning -= 1));
			});
			return { ok: true, data: cached };
		}
		return read(name, parameters, scope);
	}

	return { heldSince, addressFor, answerOf, request, ask, asked };
}
