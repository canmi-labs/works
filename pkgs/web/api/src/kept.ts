/**
 * What the server keeps of each person's latest live answers, so a reload is drawn whole from its
 * first frame with no hold. A small cache beside the browser's disk, which stays the main one. An
 * answer is served for `KEPT_ON_SERVER_MS` at most, and past that a reload is held as ./hold.ts
 * has it. See spec/web/api.md, "The server keeps the latest live answers".
 */
import type { Facets, FacetNameOf } from './contract.ts';
import { PREFIX } from './prefix.ts';

/** How long the server serves a kept answer and keeps it, the one place the hour is set. */
export const KEPT_ON_SERVER_MS = 60 * 60 * 1000;
/** The largest answer kept, in bytes of its JSON, a larger one kept by the disk alone. */
export const KEPT_BODY_MAX = 256 * 1024;
/** Where a render asks the answers kept for its live parts, by `keptAddress`. */
export const KEPT_ADDRESS = `${PREFIX}kept`;

/** Whether the server keeps the answers of `name` among `facets`, a live facet that persists. */
export function keptOnServer<F extends Facets>(facets: F, name: string): name is FacetNameOf<F> {
	const facet = facets[name] as { source: string; persist: boolean } | undefined;
	return facet?.source === 'live' && facet.persist;
}

/**
 * What a facet was asked with as one text, each value as its query carries it and the names in
 * order, so a page's parameters and the request they came in read the same.
 */
export function paramsKey(parameters: object): string {
	const entries = Object.entries(parameters)
		.filter(([, value]) => value !== undefined)
		.map(([name, value]) => [name, String(value)] as const)
		.toSorted(([one], [other]) => (one < other ? -1 : one > other ? 1 : 0));
	return JSON.stringify(Object.fromEntries(entries));
}

/** One live part a render asks, its facet and its `paramsKey`. */
export type KeptAsk = readonly [facet: string, params: string];
/** What the server kept of one, when it was read and its answer as the wire carries it. */
export type Kept = { at: number; data: unknown } | null;

/** Where the answers kept for `asks` are asked, all at once. */
export const keptAddress = (asks: readonly KeptAsk[]): string =>
	`${KEPT_ADDRESS}?asks=${encodeURIComponent(JSON.stringify(asks))}`;

/** The asks `search` carries, none where it carries none that read. */
export function asksOf(search: URLSearchParams): KeptAsk[] {
	try {
		const asks: unknown = JSON.parse(search.get('asks') ?? '[]');
		if (!Array.isArray(asks)) return [];
		return asks.filter(
			(ask): ask is KeptAsk =>
				Array.isArray(ask) &&
				ask.length === 2 &&
				typeof ask[0] === 'string' &&
				typeof ask[1] === 'string',
		);
	} catch {
		return [];
	}
}
