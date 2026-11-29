<script lang="ts">
	/**
	 * The words of an action asked twice in place: its own until armed, then `Confirm`, kept at least
	 * as wide as its own were so a longer action never shrinks and a shorter one grows only then.
	 * The rule is spec/design/components.md, "An action asked twice in place".
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { framed } from '../../../styles/src/framed.js';

	let {
		armed,
		words = 'Confirm',
		children,
	}: {
		armed: boolean;
		/** What it says once armed, Confirm unless the second choice does something else. */
		words?: string;
		children: Snippet;
	} = $props();

	let box: HTMLElement | undefined = $state();
	let held = $state(0);

	// Measured before the words change, while its own still stand.
	$effect.pre(() => {
		if (armed && box) held = box.offsetWidth;
	});

	const styles = stylex.create({
		held: (width: number) => ({ minWidth: `${width}px` }),
	});
</script>

<span bind:this={box} {...framed('inline-block', armed && held > 0 && styles.held(held))}>
	{#if armed}{words}{:else}{@render children()}{/if}
</span>
