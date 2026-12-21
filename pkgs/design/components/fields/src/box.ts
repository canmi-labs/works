/**
 * The one look of a field a person types into, the search fields' and the forms' alike. Under a
 * pointer the whole box washes, and once it takes typing only its rule lights, the ground still,
 * so a lit rule says the field is the one being typed into. A field holds `live` while focused,
 * and its structure is the frame written where each is used. Its ground is the page's unless a
 * part it stands in sets `--field-ground`, and its hover the same by `--field-hover`.
 */
import * as stylex from '@stylexjs/stylex';
import { pointer } from '../../../scale/src/scale.stylex.js';
import { borderWidth, duration, fontSize, ring } from '../../../scale/src/scale.stylex.ts';

export const box = stylex.create({
	frame: {
		borderWidth: borderWidth.hairline,
		borderStyle: 'solid',
		borderColor: 'var(--border-default)',
		backgroundColor: {
			default: 'var(--field-ground, var(--background-base))',
			':hover': { default: null, [pointer.fine]: 'var(--field-hover, var(--interaction-strong))' },
		},
		color: 'var(--foreground-muted)',
		// A press into it lights its rule alone; a key brought into it adds the ring around the box.
		outline: {
			default: 'none',
			':is([data-focus-source=kbd] *):has(input:focus-visible)': `${ring.bold} solid var(--interaction-focus)`,
		},
		transitionProperty: 'background-color, border-color',
		transitionDuration: duration.base,
	},
	/** Taking typing, its rule lit and its ground still under a pointer. */
	live: {
		borderColor: 'var(--border-strong)',
		backgroundColor: 'var(--field-ground, var(--background-base))',
	},
	/** What stands under a field, its words where the field's own begin. */
	inset: { paddingInlineStart: `calc(0.75rem + ${borderWidth.hairline})` },
	/** The input inside, the box drawing everything around it. */
	input: {
		backgroundColor: 'transparent',
		color: 'var(--foreground-strong)',
		fontSize: fontSize.body,
		outline: { default: 'none', ':focus-visible': 'none' },
		'::placeholder': { color: 'var(--foreground-muted)' },
	},
});
