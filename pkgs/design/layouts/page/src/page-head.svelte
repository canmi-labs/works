<script lang="ts">
	/**
	 * The top of a page, named once in the top bar and here for assistive technology alone, with
	 * a line of facts or a page's own `start`, as a search field, on the left and the page's actions
	 * on the right.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { fontSize } from '../../../scale/src/scale.stylex.js';

	let {
		title,
		facts,
		start,
		end,
	}: {
		title: string;
		/** Facts about what the page holds, never a sentence about the page. */
		facts?: string;
		/** What stands on the left in place of the facts. */
		start?: Snippet;
		end?: Snippet;
	} = $props();

	const styles = stylex.create({
		facts: { color: 'var(--foreground-muted)', fontSize: fontSize.body },
	});
</script>

<h1 class="sr-only">{title}</h1>
{#if facts || start || end}
	<!-- With the page's 1.5rem gap, what follows stands 2rem below, as the head stands off the bar
		above and the edges beside it. -->
	<header class="mb-2 flex flex-wrap items-center justify-between gap-4">
		{#if start}
			<!-- Taking what the actions leave, from nothing up, and wrapping only under its least. -->
			<div class="flex min-w-48 grow basis-0 items-center">{@render start()}</div>
		{:else if facts}
			<p {...stylex.attrs(styles.facts)}>{facts}</p>
		{/if}
		{#if end}<div class="ms-auto flex items-center gap-2">{@render end()}</div>{/if}
	</header>
{/if}
