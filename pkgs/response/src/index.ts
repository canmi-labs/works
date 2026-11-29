/**
 * The shape every API here answers in, `{ status, data }` or a refusal's code, message and what
 * it carries, its keys in snake_case on the wire and camelCase in code. An app answers from its
 * own table of codes through `envelope`; `codes.json` is the platform's services' table, read by
 * `src/lib.rs`. See spec/response/envelope.md, "Every answer is one envelope".
 */

/** The forms a code takes: a request refused, a thing asked for that is not there, or a moment. */
export type CodeForm = `invalid_${string}` | `no_such_${string}` | `${string}_unavailable`;

/**
 * A success carries what the route answers; a refusal carries a code for a program, a message for
 * a person, and what the refusal says more where it says more. What `data` holds is the route's.
 */
export type ApiResponse<T, C extends string = string> =
	| { status: 'success'; data: T }
	| { status: 'error'; code: C; message: string; data?: unknown };

/** How a key crosses the wire, and back. */
export interface Wire {
	/** A camelCase key as it crosses the wire, each word lowercase after an underscore. */
	snakeOf(key: string): string;
	/** A key read off the wire as code names it, the undoing of `snakeOf`. */
	camelOf(key: string): string;
	/** `value` as it is sent, every plain object's keys in snake_case, deep. */
	snakeKeys(value: unknown): unknown;
	/** `value` as it was read off the wire, every plain object's keys in camelCase, deep. */
	camelKeys(value: unknown): unknown;
}

/** `value` with every plain object's keys renamed by `rename`, deep, every value left as it is. */
function rekeyed(value: unknown, rename: (key: string) => string): unknown {
	if (Array.isArray(value)) return value.map((item) => rekeyed(item, rename));
	if (value === null || typeof value !== 'object') return value;
	const prototype = Object.getPrototypeOf(value) as unknown;
	if (prototype !== Object.prototype && prototype !== null) return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, item]) => [rename(key), rekeyed(item, rename)]),
	);
}

/**
 * The wire's names, `acronyms` each a word another standard spells in capitals, as WebAuthn's
 * `clientDataJSON`, turned as one word and back in capitals.
 */
export function wire(acronyms: readonly string[] = []): Wire {
	const capitals = new RegExp([...acronyms, '[A-Z]'].join('|'), 'g');
	const snakeOf = (key: string) => key.replace(capitals, (word) => `_${word.toLowerCase()}`);
	const camelOf = (key: string) =>
		key.replace(/_([a-z]+)/g, (_, word: string) =>
			acronyms.includes(word.toUpperCase())
				? word.toUpperCase()
				: `${word[0]!.toUpperCase()}${word.slice(1)}`,
		);
	return {
		snakeOf,
		camelOf,
		snakeKeys: (value) => rekeyed(value, snakeOf),
		camelKeys: (value) => rekeyed(value, camelOf),
	};
}

/** One app's envelope, answering and reading the codes of its own table. */
export interface Envelope<C extends string> extends Wire {
	/** Each code with its own message. */
	readonly codes: Readonly<Record<C, string>>;
	/** A refusal's body, its code's own message unless a more exact one is given. */
	errorBody(
		code: C,
		message?: string,
		data?: unknown,
	): Extract<ApiResponse<never, C>, { status: 'error' }>;
	/** A refusal as a response, uncached, what it carries in `data` in snake_case. */
	failure(status: number, code: C, message?: string, data?: unknown): Response;
	/** An answer as a response, uncached, as each is read for the one asking, in snake_case. */
	success<T>(data: T): Response;
	/** What is inside an answer, in camelCase, thrown with its code and message where refused. */
	unwrap<T>(body: unknown, source: string): T;
}

/** A table of codes whose every key takes one of the three forms, as `satisfies` would hold it. */
type Table<K> = { [code in keyof K]: code extends CodeForm ? string : never };

/** The envelope answering the codes of `codes`, its keys turned on the wire with `acronyms`. */
export function envelope<const K extends Record<string, string>>(
	codes: K & Table<K>,
	{ acronyms = [] }: { acronyms?: readonly string[] } = {},
): Envelope<Extract<keyof K, string>> {
	type C = Extract<keyof K, string>;
	const keys = wire(acronyms);
	const errorBody = (code: C, message: string = codes[code], data?: unknown) => ({
		status: 'error' as const,
		code,
		message,
		...(data === undefined ? {} : { data: keys.snakeKeys(data) }),
	});
	return {
		...keys,
		codes,
		errorBody,
		failure: (status, code, message, data) =>
			Response.json(errorBody(code, message, data), {
				status,
				headers: { 'Cache-Control': 'no-store' },
			}),
		success: (data) =>
			Response.json(
				{ status: 'success', data: keys.snakeKeys(data) },
				{ headers: { 'Cache-Control': 'no-store' } },
			),
		unwrap<T>(body: unknown, source: string): T {
			if (typeof body !== 'object' || body === null || !('status' in body)) {
				throw new Error(`${source} answered something that is not an API response`);
			}
			const answered = body as ApiResponse<T>;
			if (answered.status === 'error') {
				throw new Error(`${source} answered ${answered.code}: ${answered.message}`);
			}
			if (answered.status !== 'success') throw new Error(`${source} answered an unknown status`);
			return keys.camelKeys(answered.data) as T;
		},
	};
}
