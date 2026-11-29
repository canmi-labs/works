/** The raised piece a chosen thing stands on in a well, one look for every control that has one. */
import * as stylex from '@stylexjs/stylex';
import { borderWidth } from '../../../scale/src/scale.stylex.ts';

export const raised = stylex.create({
	/** The well the piece stands in, ruled, on the page's ground; its frame is `border p-0.5`. */
	well: {
		borderColor: 'var(--border-default)',
		backgroundColor: 'var(--background-base)',
	},
	/** The piece itself, the surface ruled and shadowed. */
	piece: {
		borderWidth: borderWidth.hairline,
		borderStyle: 'solid',
		borderColor: 'var(--border-default)',
		backgroundColor: 'var(--background-surface)',
		boxShadow: '0 1px 2px rgb(0 0 0 / 0.12)',
	},
});
