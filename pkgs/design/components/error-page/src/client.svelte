<script lang="ts">
	/**
	 * The page for an error the browser met after the page was served: no number, since nothing
	 * answered, only what happened and the way out, centered. See lib's
	 * spec/design/components.md, "An error page".
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { fontSize, lineHeight } from '../../../scale/src/scale.stylex.js';

	let {
		message = 'This page crashed in the browser. Describing what you were doing helps',
		offer,
		reason,
	}: {
		message?: string;
		offer: Snippet;
		/** Why it stopped, under the way out, where the page is one the app refuses. */
		reason?: string;
	} = $props();

	const styles = stylex.create({
		said: {
			fontSize: fontSize.body,
			lineHeight: lineHeight.relaxed,
			color: 'var(--foreground-default)',
		},
		offer: {
			fontSize: fontSize.label,
			lineHeight: lineHeight.relaxed,
			color: 'var(--foreground-muted)',
		},
	});
</script>

<div class="flex grow items-center justify-center">
	<div class="flex flex-col items-center gap-4 text-center">
		<h1 class={stylex.attrs(styles.said).class}>{message}</h1>
		<div class="flex flex-col gap-1">
			<p class={stylex.attrs(styles.offer).class}>{@render offer()}</p>
			{#if reason}<p class={stylex.attrs(styles.offer).class}>{reason}</p>{/if}
		</div>
	</div>
</div>
