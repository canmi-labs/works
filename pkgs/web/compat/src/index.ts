/**
 * Browser features missing from a browser that once crashed a reader; any one absent loads
 * core-js. A new one met in production is one more line here and one in canaries.test.ts.
 *
 * Why a list of met cases and not a complete one, why `stable` and not `es` or `actual` -- see
 * lib's spec/web/compat.md, "The API floor: a short list of canaries, and all of core-js behind
 * it".
 */
export const CANARIES: { name: string; present: () => boolean }[] = [
	{
		name: 'Array.prototype.toSorted',
		present: () => typeof Array.prototype.toSorted === 'function',
	},
	{ name: 'URL.canParse', present: () => typeof URL.canParse === 'function' },
];

/**
 * Loads core-js where a canary is missing, then tells `loaded` which were, so the list grows from
 * what readers' browsers are found to lack.
 */
export async function prepareBrowserRuntime(
	loaded: (missing: string[]) => void = () => {},
): Promise<void> {
	const missing = CANARIES.filter((one) => !one.present()).map((one) => one.name);
	if (missing.length === 0) return;
	// core-js ships no declaration for its entry points.
	// @ts-expect-error TS7016
	await import('core-js/stable');
	loaded(missing);
}
