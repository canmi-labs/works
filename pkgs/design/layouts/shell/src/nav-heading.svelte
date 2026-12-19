<script lang="ts">
	/**
	 * A group's name over its pages in a list of pages, small and quiet as a menu group's heading is,
	 * a short rule in its place while the sidebar is folded, so no page under it moves, its name then
	 * told by a tooltip where the rule is pointed at.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { REPEATED } from '../../../styles/src/selecting.js';
	import Tooltip from '../../../components/tips/src/tooltip.svelte';
	import { folding, readRail } from './folding.js';

	let { label }: { label: string } = $props();

	/** Whether the sidebar around is its icons alone, where the rule stands for the name. */
	const rail = readRail();

	const styles = stylex.create({
		heading: { color: 'var(--foreground-subtle)', fontSize: fontSize.caption },
		rule: { backgroundColor: 'var(--border-default)' },
	});
</script>

<Tooltip tip={label} side="right" instant disabled={!rail()}>
	{#snippet held(props)}
		<!-- No stop for the keyboard, as nothing is pressed here and the name is read in its place. -->
		<p
			{...props}
			tabindex={undefined}
			{...framed(`relative px-3 pt-2 pb-1 ${REPEATED}`, styles.heading)}
		>
			<span {...framed('block truncate', folding.words)}>{label}</span>
			<span
				aria-hidden="true"
				{...framed('absolute inset-x-2 top-1/2 h-px', styles.rule, folding.instead)}
			></span>
		</p>
	{/snippet}
</Tooltip>
