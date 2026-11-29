/**
 * The look a settings card and a section share, their ground and rule, their title and their
 * lead, so the two read as one kind of thing whether or not they save.
 */
import * as stylex from '@stylexjs/stylex';
import { duration, fontSize, fontWeight, lineHeight } from '../../../scale/src/scale.stylex.ts';

export const look = stylex.create({
	ground: {
		borderColor: 'var(--border-default)',
		backgroundColor: 'var(--background-surface)',
	},
	title: {
		color: 'var(--foreground-strong)',
		fontSize: fontSize.prose,
		fontWeight: fontWeight.semibold,
	},
	lead: {
		color: 'var(--foreground-muted)',
		fontSize: fontSize.body,
		lineHeight: lineHeight.relaxed,
	},
});

/**
 * The small icon button a settings row ends in, no ground until a pointer is on it; its frame,
 * `inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-icon`, is written
 * where it is used.
 */
export const quiet = stylex.create({
	button: {
		backgroundColor: { default: 'transparent', ':hover': 'var(--interaction-subtle)' },
		color: { default: 'var(--foreground-muted)', ':hover': 'var(--foreground-strong)' },
		transitionProperty: 'background-color, color',
		transitionDuration: duration.base,
	},
});
