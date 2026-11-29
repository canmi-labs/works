/**
 * A facet asked once typing has rested, its answer kept for what it was asked with alone. See
 * spec/web/api.md, "A value a command may refuse is asked first".
 */
import type { AnswerOf, FacetNameOf, Facets, ParametersOf } from '../../api/src/contract.ts';

/** How long typing rests before the facet is asked. */
export const SETTLE_MS = 400;

/** The settled asking of facets, by `ask`. */
export function settlerOf<F extends Facets>(
	ask: <N extends FacetNameOf<F>>(
		name: N,
		parameters: ParametersOf<F[N]>,
		signal?: AbortSignal,
	) => Promise<AnswerOf<F[N]> | undefined>,
) {
	/**
	 * Asks `name` with what `parameters` reads once it has held still `SETTLE_MS`, none while it
	 * reads undefined, and cuts short a question more typing has passed. Made while a component sets
	 * up.
	 */
	return function settled<N extends FacetNameOf<F>>(
		name: N,
		parameters: () => ParametersOf<F[N]> | undefined,
	): { of: (now: ParametersOf<F[N]> | undefined) => AnswerOf<F[N]> | undefined } {
		let held: { key: string; answer: AnswerOf<F[N]> } | undefined = $state();
		$effect(() => {
			const now = parameters();
			if (now === undefined) return;
			const key = JSON.stringify(now);
			const stop = new AbortController();
			const timer = setTimeout(async () => {
				// A question cut short, or a lost one, leaves the last answer standing for its own value.
				const answer = await ask(name, now, stop.signal);
				if (answer) held = { key, answer };
			}, SETTLE_MS);
			return () => {
				clearTimeout(timer);
				stop.abort();
			};
		});
		return {
			/** The answer for `now`, where the facet has given one for exactly it. */
			of: (now) =>
				now !== undefined && held?.key === JSON.stringify(now) ? held.answer : undefined,
		};
	};
}
