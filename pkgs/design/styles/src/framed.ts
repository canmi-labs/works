/**
 * Tailwind's frame and StyleX's styles on one element, its class the two together, so a one-off
 * layout stays in the markup beside what the design draws, and an app's check reads the frame.
 */
import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';

export function framed(frame: string, ...styles: (StyleXStyles | false | null | undefined)[]) {
	const drawn = stylex.attrs(...styles);
	return { ...drawn, class: [frame, drawn.class].filter(Boolean).join(' ') };
}
