/**
 * An app's calls under `/api/`, made once from its registries: the facets a page asks and a load
 * hands on, and the commands it sends, typed by them, over the app's envelope and cache. What the
 * server reads too stays plain, `@canmi/web/api/contract`, `/api/kept` and `/api/hold`. See
 * spec/web/api.md, "An app's calls are made once from its registries".
 */
import type { Envelope } from '@canmi/response';
import type { Commands, Facets } from '../../api/src/contract.ts';
import { release, type PlaceOf } from '../../api/src/hold.ts';
import { reloadedAt } from '../../api/src/reload.ts';
import { askerOf, keyOf, Refusal, SLOW_RENDER_MS, type Refused } from './ask.ts';
import { CACHE_FORM, cacheOf, client } from './cache.ts';
import { mendFuses, reportFusesTo } from './fuse.ts';
import {
	hydratedNow as hydrated,
	isHydrated,
	isOpen,
	restoredNow,
	whenOpen,
} from './gate.svelte.ts';
import { keyed, LIVE_WAIT_MS, liverOf } from './live.ts';
import { refused } from './refused.svelte.ts';
import { refusalOf, senderOf, CANCELLED } from './send.ts';
import { SETTLE_MS, settlerOf } from './settled.svelte.ts';

export type { Asked, LoadEvent, Refused } from './ask.ts';
export type { Live, LiveState } from './live.ts';
export type { Sent } from './send.ts';
export {
	CACHE_FORM,
	CANCELLED,
	client,
	isHydrated,
	isOpen,
	keyed,
	keyOf,
	LIVE_WAIT_MS,
	mendFuses,
	Refusal,
	refusalOf,
	refused,
	restoredNow,
	SETTLE_MS,
	SLOW_RENDER_MS,
};

/** The codes an app's table holds for what the api answers itself. */
type Lost = 'service_unavailable';

export interface ApiOptions<F extends Facets, C extends Commands, K extends string> {
	facets: F;
	commands: C;
	/** The app's envelope, `@canmi/response`'s, whose table holds `service_unavailable`. */
	envelope: Envelope<K | Lost>;
	/** Where the cache is kept on disk, under `localStorage`. */
	cacheKey: string;
	/** The words a read or a send that never reached the server is answered in. */
	unreachable?: string;
	/** Asks a recent proof over the page, true once given, for a command answered `no_such_proof`. */
	prove?: () => Promise<boolean>;
	/** Runs a send while the page shows it is under way, as the top bar's wait. */
	waited?: <T>(work: () => Promise<T>) => Promise<T>;
	/** Where the main area of a path was scrolled to, set before a held reload is shown. */
	placeOf?: PlaceOf;
	/** Where a blown fuse is said, as Sentry's `captureMessage`, `console.error` by default. */
	report?: (message: string) => void;
	/**
	 * Told once a call is refused `no_such_route`, the page built against a contract the server no
	 * longer answers, which only a breaking change moves; a page reloads, an app asks to be updated.
	 */
	outdated?: () => void;
	/**
	 * The scope a page's path asks under, as the tenant its first segment names: every call of that
	 * page carries it as the query's `parameter` and its answers are cached apart, so one scope's
	 * never stand for another's. None by default, every call unscoped.
	 */
	scope?: { parameter: string; of: (pathname: string) => string | undefined };
}

/** The calls of `options`' registries, made once by the app and imported by its pages and loads. */
export function createApi<const F extends Facets, const C extends Commands, K extends string>(
	options: ApiOptions<F, C, K>,
) {
	const { facets, commands, envelope, cacheKey, prove, waited, placeOf } = options;
	const lost: Refused<K | Lost> = {
		ok: false,
		code: 'service_unavailable',
		message: options.unreachable ?? envelope.codes.service_unavailable,
	};
	if (options.report) reportFusesTo(options.report);
	let told = false;
	const outdated = () => {
		if (told || !options.outdated) return;
		told = true;
		options.outdated();
	};
	whenOpen(() => void release(placeOf));
	const { due, keep, forget } = cacheOf(facets, cacheKey);
	const scopeOf = (pathname: string | undefined): string =>
		(pathname === undefined ? undefined : options.scope?.of(pathname)) ?? '';
	const scoped = (address: string, scope: string): string => {
		if (scope === '' || !options.scope) return address;
		const joined = new URLSearchParams({ [options.scope.parameter]: scope });
		return `${address}${address.includes('?') ? '&' : '?'}${joined}`;
	};
	const asker = askerOf<F, K | Lost>({ facets, envelope, lost, due, outdated, scopeOf, scoped });
	const { live } = liverOf<F, K | Lost>({
		envelope,
		lost,
		due,
		request: asker.request,
		scopeOf,
		scoped,
	});
	const { send, forgetTouched } = senderOf<F, C, K | Lost>({
		facets,
		commands,
		envelope,
		lost,
		prove,
		waited,
		outdated,
		scopeOf,
		scoped,
	});
	return {
		...asker,
		live,
		send,
		forgetTouched,
		settled: settlerOf<F>(asker.ask),
		keep,
		forget,
		due,
		/** Called once the page has hydrated, by the root layout, which reads how it came. */
		hydratedNow(): void {
			reloadedAt(undefined);
			hydrated();
		},
	};
}
