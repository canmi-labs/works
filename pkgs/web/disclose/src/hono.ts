import type { MiddlewareHandler } from 'hono';

/**
 * `X-Powered-By: Hono` on every answer, which is all Wappalyzer's Hono fingerprint reads -- and on
 * a page's own response alone, so an API answered in a browser is named too. Hono's own
 * `poweredBy` sets the header in place, which throws on an answer passed through from a `fetch`,
 * whose headers are immutable; that one is copied first. See lib's spec/web/disclose.md.
 */
export function poweredBy(): MiddlewareHandler {
	return async (c, next) => {
		await next();
		c.res = named(c.res);
	};
}

/** `response` with `X-Powered-By: Hono`, itself where its headers take it, else a copy. */
export function named(response: Response): Response {
	try {
		response.headers.set('X-Powered-By', 'Hono');
		return response;
	} catch {
		const headers = new Headers(response.headers);
		headers.set('X-Powered-By', 'Hono');
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		});
	}
}
