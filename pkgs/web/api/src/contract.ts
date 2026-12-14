/**
 * A call's contract, what it takes and what it answers as Valibot schemas, and the address it is
 * asked at under `/api/`: its name in development, and in a build the short hex of a BLAKE3 over
 * its name, revision and both schemas' required fields, so the address moves with them alone. Read
 * by the server and the page alike, and by a build outside SvelteKit, so it needs none of its
 * modules. See spec/web/api.md, "A call is a facet or a command under /api/".
 */
import { DEV } from 'esm-env';
import type * as v from 'valibot';
import { digestOf, shortHex } from './hex.ts';

export { PREFIX } from './prefix.ts';

type Schema = v.GenericSchema;

/** What a facet takes and answers, and a revision raised where a meaning moves under one shape. */
export interface Contract<P extends Schema = Schema, A extends Schema = Schema> {
	revision: number;
	/** Answered to a person not signed in, as signing in itself is. */
	open?: boolean;
	/**
	 * Answered only to a session that proved a second factor lately, where the person holds one,
	 * always or where the field named holds one of the values listed, by the app's own rule.
	 */
	proved?: boolean | { field: string; among: readonly string[] };
	/** Answered only to a person the app names an admin, and as nothing to anyone else. */
	admin?: boolean;
	parameters: P;
	answer: A;
}

/**
 * A facet, and how its answer is cached in the browser, none of it in the address, where it is
 * read from, how long it stays fresh, whether a stale one may be shown while a fresh one is read,
 * and whether it is kept on disk. See spec/web/api.md, "A facet's answer is cached as it declares".
 */
export interface FacetContract<
	P extends Schema = Schema,
	A extends Schema = Schema,
> extends Contract<P, A> {
	/** `live` reaches past the database, so a server render never waits on it. */
	source: 'database' | 'live';
	fresh: number;
	tolerant?: boolean;
	persist: boolean;
}

/** A facet's cached answers a command moves, the facet whole or the one asked with `parameters`. */
export type Touch<N extends string = string> = N | readonly [N, object];

/** What a facet's cached answer becomes once a command is done, written without a read. */
export interface Answering<N extends string = string> {
	facet: N;
	/** The answer asked with these alone, every answer of the facet where none. */
	parameters?: object;
	to: (cached: never) => unknown;
}

/**
 * A command, and what it moves, every facet answer it touches, dropped and read again, `[]` where
 * it moves none, and those it answers itself, each written in place. Either may read what was sent.
 */
export interface CommandContract<
	P extends Schema = Schema,
	A extends Schema = Schema,
> extends Contract<P, A> {
	touches: readonly Touch[] | ((sent: never) => readonly Touch[]);
	answers?: (sent: never, answered: never) => readonly Answering[];
}

/** Whether `contract` asks a recent proof for `read`, what its schema read of the request. */
export function provedFor(contract: Contract, read: unknown): boolean {
	const { proved } = contract;
	if (typeof proved !== 'object') return proved === true;
	const value = (read as Record<string, unknown> | undefined)?.[proved.field];
	return typeof value === 'string' && proved.among.includes(value);
}

/** What a page sends, before its schema reads it. */
export type ParametersOf<C extends Contract> = v.InferInput<C['parameters']>;
/** What a reader is handed, as its schema read it. */
export type ReadOf<C extends Contract> = v.InferOutput<C['parameters']>;
export type AnswerOf<C extends Contract> = v.InferOutput<C['answer']>;

/**
 * A schema as data: every field saying what it accepts, in a fixed order, without the functions
 * that run it or the messages it refuses in, so two schemas accepting one shape read the same.
 */
export function canonical(value: unknown): unknown {
	if (value instanceof RegExp) return value.toString();
	if (Array.isArray(value)) return value.map(canonical);
	if (value === null || typeof value !== 'object') {
		return typeof value === 'function' ? undefined : value;
	}
	const fields = Object.entries(value)
		.filter(
			([key, field]) => !key.startsWith('~') && key !== 'message' && typeof field !== 'function',
		)
		.toSorted(([one], [other]) => one.localeCompare(other))
		.map(([key, field]) => [key, canonical(field)]);
	return Object.fromEntries(fields);
}

/**
 * The code a call is refused with where the server holds no contract at its address, which a page
 * reads as having been built against a contract the server no longer answers.
 */
export const NO_SUCH_ROUTE = 'no_such_route';

/** The schema types an object entry may be left out under, so adding one is no change. */
const OPTIONAL = new Set(['optional', 'exact_optional', 'nullish', 'undefinedable']);

/**
 * A schema with every optional entry of its objects left out, at any depth, so a contract that
 * only grows by optional fields keeps the address it had.
 */
export function required(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(required);
	if (value === null || typeof value !== 'object') return value;
	const fields = Object.entries(value).map(([key, field]) => {
		if (key !== 'entries' || field === null || typeof field !== 'object') {
			return [key, required(field)];
		}
		const kept = Object.entries(field).filter(
			([, entry]) => !OPTIONAL.has((entry as { type?: string }).type ?? ''),
		);
		return [key, Object.fromEntries(kept.map(([name, entry]) => [name, required(entry)]))];
	});
	return Object.fromEntries(fields);
}

/**
 * The address `name` is asked at, under `PREFIX`, over its required fields alone, so an optional
 * field added moves nothing and a required one changed moves it.
 */
export function addressOf(name: string, contract: Contract): string {
	if (DEV) return name;
	const text = JSON.stringify([
		name,
		contract.revision,
		canonical(required(contract.parameters)),
		canonical(required(contract.answer)),
	]);
	return shortHex(digestOf(text));
}

/** A registry of facets, each by its name. */
export type Facets = Record<string, FacetContract>;
/** A registry of commands, each by its name. */
export type Commands = Record<string, CommandContract>;
/** The name of each facet of `F`. */
export type FacetNameOf<F> = Extract<keyof F, string>;
/** The name of each command of `C`. */
export type CommandNameOf<C> = Extract<keyof C, string>;
/** The facets of `F` a server render waits on, read from the app's own database. */
export type DatabaseFacetName<F extends Facets> = {
	[N in FacetNameOf<F>]: F[N]['source'] extends 'database' ? N : never;
}[FacetNameOf<F>];
/** The facets of `F` reaching past the database, which a load hands on unread. */
export type LiveFacetName<F extends Facets> = Exclude<FacetNameOf<F>, DatabaseFacetName<F>>;
