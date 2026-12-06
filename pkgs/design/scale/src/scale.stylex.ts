/**
 * The measures every component draws with, the same under every style, as a style changes
 * colors and never a size. `defineConsts` keeps a value as written, and `.stylex` in the name is
 * the compiler's. See spec/design/styles.md, "The scale".
 */

import * as stylex from '@stylexjs/stylex';

/**
 * A corner's rounding by what it rounds, six steps and the pill, as `rounded-*` names them in
 * ../../styles/src/tailwind.css. One of two corners nested is the outer less the padding between.
 */
export const radius = stylex.defineConsts({
	chip: 'var(--radius-chip)',
	control: 'var(--radius-control)',
	field: 'var(--radius-field)',
	panel: 'var(--radius-panel)',
	card: 'var(--radius-card)',
	stage: 'var(--radius-stage)',
	full: 'var(--radius-full)',
});

/** Type sizes named for what they set, smallest first. */
export const fontSize = stylex.defineConsts({
	/** A note beside something else: a status, a count under a name. */
	caption: '0.75rem',
	/** A label, and what is said second about a thing. */
	label: '0.8125rem',
	/** Running text, a link, a name. */
	body: '0.875rem',
	/** Text to be read, at the size the reader's browser asks for. */
	prose: '1rem',
	/** A section's title. */
	title: '1.25rem',
	/** A page's title, or a card's that stands for one. */
	headline: '1.5rem',
	/** A document's title, the largest words, and a number read at a glance. */
	display: '2rem',
});

/** A line's height to its type, named and valued as Tailwind's `leading-*`. */
export const lineHeight = stylex.defineConsts({
	relaxed: 1.625,
});

export const fontWeight = stylex.defineConsts({
	regular: 400,
	medium: 500,
	semibold: 600,
});

export const borderWidth = stylex.defineConsts({
	/** One device pixel's rule at the default density. */
	hairline: '1px',
});

/**
 * How wide a ring around a control is drawn, by what it says. See spec/design/styles.md,
 * "The focus ring marks the control a key reached, in its shape".
 */
export const ring = stylex.defineConsts({
	/** A choice standing unpicked, its own rule in `--border-default`. */
	rest: '1px',
	/** The accent of every ring, flush or apart, a key's focus always among them. */
	bold: '2px',
	/** How far a ring stands apart from a bare mark it surrounds. */
	offset: '2px',
});

export const duration = stylex.defineConsts({
	/** A color or a ground changing under the pointer. */
	base: '200ms',
});

/**
 * Whether the device points finely and hovers, as a mouse does. A wash under the pointer is drawn
 * there alone, as a touch screen keeps `:hover` on what was last pressed; a press shows it briefly.
 */
export const pointer = stylex.defineConsts({
	fine: '@media (hover: hover) and (pointer: fine)',
});
