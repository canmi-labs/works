/**
 * The SvelteKit glue for `@canmi/kit/state/kept`: it reads the request's cookies off the page the
 * root layout's server load hands on, and keeps the app's records. Called at module load from
 * hooks.client.ts and hooks.server.ts, before anything reads a preference, as it only stores.
 */
import { page } from '$app/state';
import type { Container } from '@canmi/kit/behavior/state';
import { keepLocalIn, keepRequestIn, keepTabIn, type KeptCookies } from '@canmi/kit/state/kept';

/** The app's records, the host's in `localStorage` and the sitting's in `sessionStorage`. */
export interface Seams {
	reader: Container;
	tab: Container;
}

/** Wires each seam of `@canmi/kit/state/kept`, the request read lazily, as it is drawn. */
export function wireSeams({ reader, tab }: Seams): void {
	keepRequestIn((name) => (page.data as { cookies?: KeptCookies }).cookies?.[name]);
	keepLocalIn(reader);
	keepTabIn(tab);
}
