/**
 * A signed-in person's whole page, kept a minute in the Cache API by the build, an epoch every
 * change bumps and what it read of its request. Moved from the console, spec/web/pages.md.
 */
import { bytesToHex } from '@noble/hashes/utils.js';
import { digestOf } from '../../api/src/hex.ts';
import { PREFIX } from '../../api/src/prefix.ts';

/** How long a page is kept, so a change made past the app shows within it. */
export const PAGE_KEPT_S = 60;

/** How long the epoch is kept where the app runs, so a bump made elsewhere shows within it. */
export const EPOCH_KEPT_S = 10;

const ORIGIN = 'https://html.cache';
const EPOCH_AT = `${ORIGIN}/epoch`;

/** The app's one counter of changes, kept in its own database. */
export interface Epochs {
	/** The epoch now, 0 before any change. */
	read(): Promise<number>;
	/** One more than the epoch was, kept. */
	bump(): Promise<number>;
}

/** What a page's render read of its request, the whole of what its key is made from. */
export interface Asked {
	/** The session's id, never its token. */
	session: string;
	host: string;
	/** The path with its query. */
	path: string;
	/** The request's cookies, every one a render may read. */
	cookies: readonly { name: string; value: string }[];
}

/** The Cache API's store for pages, none where the runtime has none, as in tests. */
async function pageCache(): Promise<Cache | undefined> {
	try {
		return typeof caches === 'undefined' ? undefined : await caches.open('html');
	} catch {
		return undefined;
	}
}

/** Keeps `epoch` where the app runs, a failure leaving the next read to the database. */
async function keepEpoch(cache: Cache | undefined, epoch: number): Promise<void> {
	const headers = { 'cache-control': `max-age=${EPOCH_KEPT_S}` };
	await cache?.put(EPOCH_AT, new Response(String(epoch), { headers })).catch(() => undefined);
}

/** What the cache adds to an answer it holds, none of which is the page's own. */
const ADDED = ['cache-control', 'cf-cache-status', 'age', 'expires'];

/**
 * Whether `response` may be kept, a page drawn whole that sets no cookie and says nothing itself of
 * how it is cached, as a page carrying a token does.
 */
export function keepable(response: Response): boolean {
	const { status, headers } = response;
	const html = headers.get('content-type')?.startsWith('text/html') ?? false;
	return status === 200 && html && !headers.has('set-cookie') && !headers.has('cache-control');
}

/** What an app hands `pagesOf`, its session's cookie, its epochs and its changing routes. */
export interface PagesOptions {
	/** The cookie signing a person in, left out of a key as the session's id stands for it. */
	session: string;
	epochs: Epochs;
	/** Routes answered past a page that change what a page draws, each bumping the epoch. */
	changing: ReadonlySet<string>;
}

/** An app's kept pages, each call reading or keeping them as its options say. */
export function pagesOf({ session, epochs, changing }: PagesOptions) {
	/** The epoch now, kept where the app runs or read from the database. */
	async function epochOf(): Promise<number> {
		const cache = await pageCache();
		const hit = await cache?.match(EPOCH_AT).catch(() => undefined);
		if (hit) return Number(await hit.text());
		const epoch = await epochs.read();
		await keepEpoch(cache, epoch);
		return epoch;
	}

	/** Bumps the epoch once a change is made, kept where the app runs at once, and gives it. */
	async function bumpEpoch(): Promise<number> {
		const epoch = await epochs.bump();
		await keepEpoch(await pageCache(), epoch);
		return epoch;
	}

	/**
	 * Where the page `asked` names is kept under `build` and `epoch`, those two written plain and the
	 * rest as the BLAKE3 of one line of JSON, so no two different asks read alike.
	 */
	function pageAt(build: string, epoch: number, asked: Asked): string {
		const cookies = asked.cookies
			.filter(({ name }) => name !== session)
			.map(({ name, value }) => [name, value] as const)
			.sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : x > y ? 1 : 0) : a < b ? -1 : 1));
		const line = JSON.stringify({
			session: asked.session,
			host: asked.host,
			path: asked.path,
			cookies,
		});
		return `${ORIGIN}/v${build}/e${epoch}/${bytesToHex(digestOf(line))}`;
	}

	/** The page kept at `at`, as it was answered, none where none is kept. */
	async function keptPage(at: string): Promise<Response | undefined> {
		const cache = await pageCache();
		const hit = await cache?.match(at).catch(() => undefined);
		if (!hit) return undefined;
		const headers = new Headers(hit.headers);
		for (const name of ADDED) headers.delete(name);
		return new Response(hit.body, { status: hit.status, headers });
	}

	/** Keeps `response` at `at` where it may be, its body copied before it is sent. */
	function keepPage(at: string, response: Response): Promise<void> | undefined {
		if (!keepable(response)) return undefined;
		const copy = response.clone();
		return (async () => {
			const cache = await pageCache();
			const headers = new Headers(copy.headers);
			headers.set('cache-control', `max-age=${PAGE_KEPT_S}`);
			await cache
				?.put(at, new Response(copy.body, { status: copy.status, headers }))
				.catch(() => undefined);
		})();
	}

	/**
	 * Whether a request of `method` to `path` and `route` changes what a page draws, answered
	 * `status`, as a command is and a changing route's read, either refused changing nothing.
	 */
	function changes(method: string, path: string, route: string | null, status: number): boolean {
		if (status >= 400 && status < 500) return false;
		if (method === 'POST' && path.startsWith(PREFIX)) return true;
		return method === 'GET' && route !== null && changing.has(route);
	}

	return { epochOf, bumpEpoch, pageAt, keptPage, keepPage, changes };
}
