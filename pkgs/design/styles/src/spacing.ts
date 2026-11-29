/**
 * The spacing steps design allows, in Tailwind's quarter rems, a padding, a margin or a gap
 * taking one of them, negated where it pulls, read by an app's check of markup and StyleX alike.
 */
export const STEPS = ['0', '0.5', '1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '12'] as const;

/** Each step as the rem StyleX writes it. */
export const REMS = new Set(STEPS.map((step) => `${Number(step) / 4}rem`));

/** The least room a layer over the page, as a menu, keeps off the window's edges, in px. */
export const WINDOW_INSET = 16;
