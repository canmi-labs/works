<script lang="ts">
	/**
	 * A thin bar across the top while a press waits on its page's facets or a command is under way,
	 * shown only once the wait outlasts a glance, so a page read ahead moves at once with nothing
	 * drawn. It eases toward the end and never reaches it; the wait ending takes it away. Still for a
	 * reader moving less.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { reducedMotion } from '@canmi/kit/motion/preference';
	import { framed } from '../../../styles/src/framed.js';
	import { waiting } from './waiting.svelte.js';

	let {
		navigating,
	}: {
		/** Whether a move to another page is under way, as SvelteKit's `navigating.to` says. */
		navigating: () => boolean;
	} = $props();

	/** How long a wait runs before the bar is drawn. */
	const GLANCE_MS = 120;

	let shown = $state(false);
	let still = $state(false);
	$effect(() => {
		if (!navigating() && !waiting()) {
			shown = false;
			return;
		}
		const timer = setTimeout(() => {
			still = reducedMotion();
			shown = true;
		}, GLANCE_MS);
		return () => clearTimeout(timer);
	});

	const reach = stylex.keyframes({
		from: { transform: 'scaleX(0)' },
		to: { transform: 'scaleX(0.9)' },
	});

	const styles = stylex.create({
		bar: {
			backgroundColor: 'var(--interaction-focus)',
			transformOrigin: 'left',
		},
		moving: {
			animationName: reach,
			animationDuration: '8s',
			animationTimingFunction: 'cubic-bezier(0.1, 0.6, 0.2, 1)',
			animationFillMode: 'forwards',
		},
	});
</script>

{#if shown}
	<div
		aria-hidden="true"
		{...framed(
			'pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5',
			styles.bar,
			!still && styles.moving,
		)}
	></div>
{/if}
