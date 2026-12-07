/**
 * What answering a request waited on, each step and the whole, said in `Server-Timing` on every
 * answer, as the console's hooks first said it. See spec/web/timing.md.
 */
import type { Handle } from '@sveltejs/kit/hooks';

/** One step, its name, the milliseconds it waited, and what it was where that is said. */
export type Step = readonly [name: string, ms: number, description?: string];

/** Each request's steps, by what its handles and loads share, gone with it. */
const spent = new WeakMap<object, Step[]>();

/**
 * What a request's steps are kept on, its `locals`, which every copy of its event shares, as
 * SvelteKit hands each sequenced handle a copy of its own, and the event itself where it has none.
 */
const keyOf = (event: object): object => (event as { locals?: object }).locals ?? event;

/** The steps answering `event` has waited on so far. */
export const stepsOf = (event: object): readonly Step[] => spent.get(keyOf(event)) ?? [];

/**
 * Waits on `act` as the step `name` of answering `event`. A Worker's clock moves only across I/O,
 * so a step's time is its waiting, and work on the CPU shows as none.
 */
export async function timed<T>(
	event: object,
	name: string,
	act: () => Promise<T>,
	description?: string | ((done: T) => string | undefined),
): Promise<T> {
	const started = performance.now();
	let said = typeof description === 'string' ? description : undefined;
	try {
		const done = await act();
		if (typeof description === 'function') said = description(done);
		return done;
	} finally {
		const key = keyOf(event);
		const steps = spent.get(key) ?? [];
		steps.push([name, performance.now() - started, said]);
		spent.set(key, steps);
	}
}

/** A description as a quoted string of the header, its quotes and backslashes escaped. */
const quoted = (text: string) => `"${text.replace(/["\\]/g, (character) => `\\${character}`)}"`;

/** `steps` as `Server-Timing` writes them, each its name, its duration and what it was. */
export const timingLine = (steps: readonly Step[]): string =>
	steps
		.map(([name, ms, description]) =>
			[
				`${name};dur=${ms.toFixed(1)}`,
				...(description ? [`desc=${quoted(description)}`] : []),
			].join(';'),
		)
		.join(', ');

/** `response` with `name` set, copied first where its headers are immutable, as a fetch's are. */
function withHeader(response: Response, name: string, value: string): Response {
	try {
		response.headers.set(name, value);
		return response;
	} catch {
		const headers = new Headers(response.headers);
		headers.set(name, value);
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		});
	}
}

/** Every answer says in `Server-Timing` what it waited on, each step and then the whole. */
export const serverTimed: Handle = async ({ event, resolve }) => {
	const started = performance.now();
	const response = await resolve(event);
	const total: Step = ['total', performance.now() - started];
	return withHeader(response, 'server-timing', timingLine([...stepsOf(event), total]));
};
