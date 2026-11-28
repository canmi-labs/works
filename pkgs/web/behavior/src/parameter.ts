/**
 * The address moved in place, and a query a page is opened with to say something once, as
 * `?problem=`, taken off it once the page stands, so a reload finds the page as it is. The
 * console's docs/shell.md, "A problem in the address is said once".
 */
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';

/**
 * What a page says for a `?problem=`: its words, and whether it is a breakage worth a report, as a
 * failed sign-in is, or a refusal the person can act on, as an expired one is, which offers none.
 */
export interface Problem {
	words: string;
	report: boolean;
}

/** Moves the address to `path` in place, no load run and no history step, the page's state kept. */
export function replaceAddress(path: string): void {
	void goto(path, { state: page.state, shallow: true, replace: true });
}

/** Takes `name` off the address once mounted, the page and what it read left as they are. */
export function takeParameter(name: string): void {
	onMount(() => {
		const url = new URL(location.href);
		if (!url.searchParams.has(name)) return;
		url.searchParams.delete(name);
		replaceAddress(url.pathname + url.search + url.hash);
	});
}
