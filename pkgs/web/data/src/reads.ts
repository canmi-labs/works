/**
 * A read kept a short while in the Cache API where the app runs, so most requests skip the
 * database, each dropped at once by what changes it. Moved from the console, spec/web/reads.md.
 */

/** How one kind of read is kept, its store's name and how long a read stands. */
export interface Reads {
	/** The store's name, and the host its keys are addressed under. */
	store: string;
	/** How long a read is kept, in seconds. */
	seconds: number;
}

/** What is kept of a read, its value and the moment past which it is never answered. */
interface Kept<T> {
	value: T;
	until: number;
}

/** The store `name`, none where the runtime has no Cache API, as in tests and on node. */
async function opened(name: string): Promise<Cache | undefined> {
	try {
		return typeof caches === 'undefined' ? undefined : await caches.open(name);
	} catch {
		return undefined;
	}
}

/** Where the read `key` of `reads` is kept, a key naming nothing secret, as a session's id. */
const addressOf = (reads: Reads, key: string) =>
	`https://${reads.store}.cache/${encodeURIComponent(key)}`;

/**
 * The read `key`, as kept where it stands short of its end, else read by `read` and kept, nothing
 * kept where it reads nothing; `until` names a moment the value never outlives, as a session's end.
 */
export async function keptRead<T>(
	reads: Reads,
	key: string,
	read: () => Promise<T | undefined>,
	until?: (value: T) => number,
): Promise<T | undefined> {
	const cache = await opened(reads.store);
	const at = addressOf(reads, key);
	const hit = await cache?.match(at).catch(() => undefined);
	if (hit) {
		const kept = (await hit.json().catch(() => undefined)) as Kept<T> | undefined;
		if (kept && kept.until > Date.now()) return kept.value;
	}
	const value = await read();
	if (value !== undefined && cache) {
		const headers = { 'cache-control': `max-age=${reads.seconds}` };
		const kept: Kept<T> = { value, until: until?.(value) ?? Number.MAX_SAFE_INTEGER };
		await cache.put(at, Response.json(kept, { headers })).catch(() => undefined);
	}
	return value;
}

/** Drops what is kept of the reads `keys`, a failure leaving each to lapse on its own. */
export async function forgetReads(reads: Reads, keys: readonly string[]): Promise<void> {
	const cache = await opened(reads.store);
	if (!cache) return;
	await Promise.all(keys.map((key) => cache.delete(addressOf(reads, key)).catch(() => false)));
}
