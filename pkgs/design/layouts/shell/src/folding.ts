/**
 * How what stands in the sidebar moves as it folds to its icons, read from `--folded`, which
 * ./shell.svelte carries from 0 to 1 as it folds, and from `RAIL`, its context. The icons move with
 * its edge and the words come and go. spec/design/layouts.md, "The sidebar folds to its icons".
 */
import * as stylex from '@stylexjs/stylex';
import { getContext, setContext } from 'svelte';

const RAIL = Symbol('rail');

/** How a drag on the sidebar's edge leaves it, for the app to keep: folded, gone and how wide. */
export interface Arranged {
	/** Folded, to its icons or off the screen. */
	folded: boolean;
	/** Folded off the screen whole rather than to its icons. */
	hidden: boolean;
	/** How wide it stands unfolded, in pixels. */
	width: number;
}

/** Tells what stands in the sidebar whether it is drawn as its icons alone, by `folded`. */
export function tellRail(folded: () => boolean): void {
	setContext(RAIL, folded);
}

/** Reads whether the sidebar around is drawn as its icons alone, never so outside one. */
export function readRail(): () => boolean {
	return getContext<(() => boolean) | undefined>(RAIL) ?? (() => false);
}

/** Every one of them drawn from `--folded` alone, with no timing of its own, so all move as one. */
export const folding = stylex.create({
	/** Words beside an icon, cut plainly by the moving edge rather than by an ellipsis. */
	words: {
		opacity: 'calc(1 - var(--folded, 0))',
		textOverflow: { default: 'ellipsis', ':is([data-folding] *)': 'clip' },
	},
	/** What stands in the words' place while folded, as the rule for a group's name. */
	instead: { opacity: 'var(--folded, 0)' },
	/** A row's icon, folded in the middle of a wash as wide as it is tall. */
	icon: { transform: 'translateX(calc(var(--folded, 0) * -4px))' },
});
