<script lang="ts">
	/**
	 * A group's name over its pages in a list of pages, small and quiet as a menu group's heading is,
	 * a short rule in its place while the sidebar is folded, so no page under it moves.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { REPEATED } from '../../../styles/src/selecting.js';
	import { folding } from './folding.js';

	let { label }: { label: string } = $props();

	const styles = stylex.create({
		heading: { color: 'var(--foreground-subtle)', fontSize: fontSize.caption },
		rule: { backgroundColor: 'var(--border-default)' },
	});
</script>

<p {...framed(`relative px-3 pt-2 pb-1 ${REPEATED}`, styles.heading)}>
	<span {...framed('block truncate', folding.words)}>{label}</span>
	<span
		aria-hidden="true"
		{...framed('absolute inset-x-2 top-1/2 h-px', styles.rule, folding.instead)}
	></span>
</p>
