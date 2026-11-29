/**
 * Whether a tab keeps every page's scroll place or the page in view alone, the default, kept as
 * `scroll` in the `switches` cookie. The console's docs/shell.md, "A level's places are forgotten".
 */
import { preference } from './kept.svelte.ts';

/** Whether every place is kept, `on` in the switch while on and nothing while off. */
export const scrollsKept = preference<boolean>({
	cookie: 'switches',
	field: 'scroll',
	read: (raw) => raw === 'on',
	write: (on) => (on ? 'on' : undefined),
});

/** Whether the tab keeps every page's place, as memory holds it. */
export const keepsEveryPlace = (): boolean => scrollsKept.current;

/** Keeps the choice on `domain`, off, the default, by keeping nothing. */
export function saveKeepsEveryPlace(on: boolean, domain: string | undefined): void {
	scrollsKept.set(on, domain);
}
