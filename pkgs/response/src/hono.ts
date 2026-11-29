/**
 * Hono's own refusals answered in an app's envelope: a path no route takes, and an error thrown
 * anywhere below a route, which Hono answers as `text/plain` unless told otherwise, so a caller
 * parsing JSON gets a syntax error instead of a message. See spec/response/envelope.md, "A Hono API
 * answers its own refusals in the envelope".
 */
import type { Env, Hono, Schema } from 'hono';
import type { Envelope } from './index.ts';

export interface EnvelopeErrors<C extends string> {
	/** What a refusal's `Cache-Control` says: `no-store` unless the app says otherwise. */
	cacheControl?: string;
	/** A path no route takes: 404 `no_such_route` unless the app answers another, or `false`. */
	notFound?: { status: number; code: C } | false;
	/** Where a thrown error is said before the refusal is answered: `console.error` by default. */
	log?: (error: unknown) => void;
}

/** The codes the refusals answer unless told otherwise, which the app's table holds. */
type Answers = 'no_such_route' | 'service_unavailable';

/**
 * Installs both on `app`, `notFound` answering its code and `onError` saying what was thrown and
 * answering 500 `service_unavailable`, each from `envelope`, uncached unless `cacheControl` says
 * more; answers the app it was handed.
 */
export function envelopeErrors<C extends string, E extends Env, S extends Schema, B extends string>(
	envelope: Envelope<C | Answers>,
	app: Hono<E, S, B>,
	options: EnvelopeErrors<C | Answers> = {},
): Hono<E, S, B> {
	const headers = { 'Cache-Control': options.cacheControl ?? 'no-store' };
	const log = options.log ?? ((error: unknown) => console.error(error));
	const refusal = (status: number, code: C | Answers) =>
		Response.json(envelope.errorBody(code), { status, headers });
	if (options.notFound !== false) {
		const { status, code } = options.notFound ?? { status: 404, code: 'no_such_route' as const };
		app.notFound(() => refusal(status, code));
	}
	app.onError((error) => {
		log(error);
		return refusal(500, 'service_unavailable');
	});
	return app;
}
