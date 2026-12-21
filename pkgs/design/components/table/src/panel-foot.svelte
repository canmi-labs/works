<script lang="ts">
	/**
	 * The foot of a table row's open panel, its last part, washed as the row's head is and reaching
	 * the panel's edges, so the panel ends as plainly as it begins. ./table.svelte draws the panel.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { framed } from '../../../styles/src/framed.js';

	let { children }: { children: Snippet } = $props();

	const styles = stylex.create({
		foot: {
			backgroundColor: 'var(--interaction-subtle)',
			borderTopColor: 'var(--border-subtle)',
		},
	});
</script>

<!-- Out past the panel's own padding, px-5 and pb-4 in ./table.svelte, to its edges. -->
<div {...framed('-mx-5 -mb-4 flex flex-wrap items-center gap-3 border-t px-5 py-3', styles.foot)}>
	{@render children()}
</div>
