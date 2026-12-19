/**
 * The scrollbar of a list inside a panel, as a menu's or a choice's, where the system's would lie
 * over the rows and run into the panel's round corners. spec/design/components.md, "A list that
 * scrolls inside a panel".
 */
import * as stylex from '@stylexjs/stylex';

/** A browser that takes no drawn scrollbar, given a thin one of its own. */
const UNDRAWN = '@supports not selector(::-webkit-scrollbar)';

/** The scrollbar's room, and the edge the rows end at before it. */
const ROOM = '0.5rem';
const ROWS = `calc(100% - ${ROOM})`;
/** A row's own corner, nested in the panel's, and how near the bare corner its curve is drawn. */
const CORNER = '(var(--outer-radius) - var(--inset))';
const R = `calc${CORNER}`;
const C = `calc(${CORNER} * 0.09)`;
const ROWS_R = `calc(100% - ${ROOM} - ${CORNER})`;
const ROWS_C = `calc(100% - ${ROOM} - ${CORNER} * 0.09)`;
const FOOT_R = `calc(100% - ${CORNER})`;
const FOOT_C = `calc(100% - ${CORNER} * 0.09)`;

export const scrolling = stylex.create({
	/** On the panel's edge in a room of its own, so no wash runs under it, clear of both corners. */
	panel: {
		scrollbarColor: { default: 'auto', [UNDRAWN]: 'var(--border-strong) transparent' },
		scrollbarWidth: { default: 'auto', [UNDRAWN]: 'thin' },
		'::-webkit-scrollbar': { width: ROOM },
		'::-webkit-scrollbar-track': { backgroundColor: 'transparent', marginBlock: '0.5rem' },
		'::-webkit-scrollbar-thumb': {
			backgroundClip: 'padding-box',
			backgroundColor: 'var(--border-strong)',
			borderColor: 'transparent',
			borderRadius: '999px',
			borderStyle: 'solid',
			borderWidth: '2px',
		},
	},
	/** Its room kept while nothing overflows, so a list narrowed by typing moves nothing aside. */
	kept: { scrollbarGutter: 'stable' },
	/**
	 * A row passing either end is cut in its own rounded shape, so its wash seems to close as it goes
	 * and keeps its distance from the panel, the scrollbar's room left whole beside it. It stands on
	 * an element `--outer-radius` and `--inset` are set on, as a nested corner is.
	 */
	cut: {
		clipPath: `shape(from ${R} 0, hline to ${ROWS_R}, curve to ${ROWS} ${R} with ${ROWS_C} 0 / ${ROWS} ${C}, hline to 100%, vline to ${FOOT_R}, hline to ${ROWS}, curve to ${ROWS_R} 100% with ${ROWS} ${FOOT_C} / ${ROWS_C} 100%, hline to ${R}, curve to 0 ${FOOT_R} with ${C} 100% / 0 ${FOOT_C}, vline to ${R}, curve to ${R} 0 with 0 ${C} / ${C} 0, close)`,
	},
});
