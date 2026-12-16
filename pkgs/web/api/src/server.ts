/**
 * The server's half of an app's calls under `/api/`, as the console first answered them: each
 * facet asked by GET and each command sent by POST at its address, what it takes checked by its
 * schema and answered by the app's reader in the app's envelope. Read by a Worker's build outside
 * SvelteKit, so it needs none of SvelteKit's modules. See spec/web/api.md, "The server answers".
 */
import type { Envelope } from '@canmi/response';
import type { Context as HonoContext, Env, Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import * as v from 'valibot';
import { addressOf, PREFIX, type AnswerOf, type Contract, type ReadOf } from './contract.ts';

/** The codes the router answers itself, which every app's envelope holds. */
export type RouterCode =
	| 'no_such_route'
	| 'invalid_origin'
	| 'invalid_session'
	| 'invalid_body'
	| 'invalid_parameters';

/** A refusal a reader throws, answered as its code and its words, and what it carries. */
export class Refused<C extends string = string> extends Error {
	constructor(
		readonly status: number,
		readonly code: C,
		readonly words?: string,
		readonly data?: object,
	) {
		super(words ?? code);
	}
}

/** Refuses the call being read, answered in the envelope as `code`. */
export function refuse<C extends string>(
	status: number,
	code: C,
	words?: string,
	data?: object,
): never {
	throw new Refused(status, code, words, data);
}

/** What every call carries, whatever the app reads of who asked. */
export interface Called {
	url: URL;
	request: Request;
	/** What the browser said it was. */
	agent: string | null;
	/** The cookie named, as the request carries it. */
	cookie(name: string): string | undefined;
	/** A cookie to set with the answer, written whole. */
	setCookie(line: string): void;
}

/** How one facet or command is answered, from the app's context of the call and what it took. */
export type Reader<C extends Contract, X> = (
	context: X,
	parameters: ReadOf<C>,
) => Promise<AnswerOf<C>>;
export type Readers<T extends Record<string, Contract>, X> = { [N in keyof T]: Reader<T[N], X> };

/**
 * A reader of each name as the router takes them, whatever context each reads, so an app may type
 * its own more closely, as one open contract read with less than the rest.
 */
export type Answerers<T> = {
	[N in keyof T]: (context: never, parameters: never) => Promise<unknown>;
};

/** What follows a reading, once it answered and where it was refused, as a server's cache. */
export interface Following {
	answered(data: unknown): Promise<void>;
	refused?(): Promise<void>;
}

/** One call as an app's hooks see it, what it is and what it took. */
export interface Reading<X> {
	kind: 'facet' | 'command';
	name: string;
	contract: Contract;
	context: X;
	read: unknown;
	/** The query a facet was asked with, as it came. */
	query: Record<string, string>;
}

/** An app's registries, its readers and what only it knows of who may ask what. */
export interface Routes<
	F extends Record<string, Contract>,
	C extends Record<string, Contract>,
	K extends string,
	E extends Env,
	X,
> {
	facets: F;
	commands: C;
	envelope: Envelope<K | RouterCode>;
	readers: { facets: Answerers<F>; commands: Answerers<C> };
	/** The app's context of one call, who asked and what else its readers need. */
	contextOf(c: HonoContext<E>, called: Called): X | Promise<X>;
	/** Whether the call is from someone signed in, as all but an open contract ask. */
	signedIn(context: X): boolean;
	/** A refusal of the app's own before reading, as an admin's call elsewhere or a proof lacking. */
	admit?(reading: Reading<X>): Response | undefined | Promise<Response | undefined>;
	/** What follows a reading, as a server's kept answers, none where nothing does. */
	following?(reading: Reading<X>): Following | undefined;
}

/** Each name by the address it is asked at, worked out once. */
export function byAddress<T extends Record<string, Contract>>(
	contracts: T,
): Map<string, keyof T & string> {
	return new Map(
		Object.entries(contracts).map(([name, contract]) => [addressOf(name, contract), name]),
	);
}

/**
 * Answers every facet by GET and every command by POST at `${PREFIX}:address` on `app`. A change is
 * taken only from a page on the origin it is sent to, and a contract that is not open only from
 * someone signed in; what a call takes is read through the envelope's `camelKeys` and its schema.
 */
export function route<
	F extends Record<string, Contract>,
	C extends Record<string, Contract>,
	K extends string,
	E extends Env,
	X,
>(app: Hono<E>, routes: Routes<F, C, K, E, X>): void {
	const { envelope } = routes;
	const facetAt = byAddress(routes.facets);
	const commandAt = byAddress(routes.commands);
	app.on(['GET', 'POST'], `${PREFIX}:address`, async (c) => {
		const command = c.req.method === 'POST';
		const at = c.req.param('address') ?? '';
		const name = command ? commandAt.get(at) : facetAt.get(at);
		if (!name) return envelope.failure(404, 'no_such_route');
		const url = new URL(c.req.url);
		if (command && c.req.header('origin') !== url.origin) {
			return envelope.failure(403, 'invalid_origin');
		}
		const contract = (command ? routes.commands[name] : routes.facets[name]) as Contract;
		const headers = new Headers();
		const context = await routes.contextOf(c as HonoContext<E>, {
			url,
			request: c.req.raw,
			agent: c.req.header('user-agent') ?? null,
			cookie: (named) => getCookie(c, named),
			setCookie: (line) => headers.append('Set-Cookie', line),
		});
		if (!contract.open && !routes.signedIn(context)) {
			return envelope.failure(401, 'invalid_session');
		}
		const query = command ? {} : present(c.req.query());
		const given = command ? await c.req.json().catch(() => undefined) : query;
		const parsed = v.safeParse(contract.parameters, envelope.camelKeys(given));
		if (!parsed.success) {
			return command
				? envelope.failure(400, 'invalid_body', parsed.issues[0].message)
				: envelope.failure(400, 'invalid_parameters');
		}
		const reading: Reading<X> = {
			kind: command ? 'command' : 'facet',
			name,
			contract,
			context,
			read: parsed.output,
			query,
		};
		const refused = await routes.admit?.(reading);
		if (refused) return refused;
		const readers = command ? routes.readers.commands : routes.readers.facets;
		const reader = readers[name] as unknown as Reader<Contract, X>;
		const following = routes.following?.(reading);
		try {
			const data = await reader(context, parsed.output);
			await following?.answered(data);
			const response = envelope.success(data);
			for (const [header, value] of headers) response.headers.append(header, value);
			return response;
		} catch (error) {
			if (!(error instanceof Refused)) throw error;
			await following?.refused?.();
			return envelope.failure(error.status, error.code as K, error.words, error.data);
		}
	});
}

/** The parameters a query names, each with its value, as Hono reads none of them as missing. */
function present(query: Record<string, string | undefined>): Record<string, string> {
	const named: Record<string, string> = {};
	for (const [key, value] of Object.entries(query)) if (value !== undefined) named[key] = value;
	return named;
}
