<script lang="ts">
	/**
	 * The words of an action asked twice in place: its own until armed, then `Confirm`, kept at least
	 * as wide as its own were so a longer action never shrinks and a shorter one grows only then.
	 * The rule is spec/design/components.md, "An action asked twice in place".
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { duration } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		armed,
		words = 'Confirm',
		eased = false,
		children,
	}: {
		armed: boolean;
		/** What it says once armed, Confirm unless the second choice does something else. */
		words?: string;
		/**
		 * As wide as the word it shows, the width easing between its two from the start edge, as a box
		 * laid solid once armed grows to its new words rather than snapping.
		 */
		eased?: boolean;
		children: Snippet;
	} = $props();

	let box: HTMLElement | undefined = $state();
	let held = $state(0);

	// Measured before the words change, while its own still stand.
	$effect.pre(() => {
		if (armed && box) held = box.offsetWidth;
	});

	// Each word's own width, both drawn so either is measured while the other shows.
	// The unseen one stands out of flow, so the first frame is as wide as the words it shows.
	let own = $state(0);
	let asked = $state(0);
	const shown = $derived(armed ? asked : own);

	const styles = stylex.create({
		held: (width: number) => ({ minWidth: `${width}px` }),
		eased: {
			transitionProperty: 'width',
			transitionDuration: {
				default: duration.base,
				'@media (prefers-reduced-motion: reduce)': '0s',
			},
			transitionTimingFunction: 'ease-out',
		},
		wide: (width: number) => ({ width: `${width}px` }),
	});
</script>

{#if eased}
	<span
		{...framed(
			'relative inline-grid justify-items-start overflow-hidden whitespace-nowrap',
			styles.eased,
			shown > 0 && styles.wide(shown),
		)}
	>
		<span
			bind:offsetWidth={own}
			class={['col-start-1 row-start-1', armed && 'invisible absolute start-0 top-0']}
			aria-hidden={armed}
		>
			{@render children()}
		</span>
		<span
			bind:offsetWidth={asked}
			class={['col-start-1 row-start-1', !armed && 'invisible absolute start-0 top-0']}
			aria-hidden={!armed}
		>
			{words}
		</span>
	</span>
{:else}
	<span bind:this={box} {...framed('inline-block', armed && held > 0 && styles.held(held))}>
		{#if armed}{words}{:else}{@render children()}{/if}
	</span>
{/if}
