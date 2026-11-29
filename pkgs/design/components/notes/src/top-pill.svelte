<script lang="ts">
	/**
	 * A strong pill on a button's top rule, its end where the corner's curve ends and pressed through
	 * to the button, laid inside the button's own relative box.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import Pill from './pill.svelte';
	import { framed } from '../../../styles/src/framed.js';

	let { children }: { children: Snippet } = $props();

	const styles = stylex.create({
		/** The card's own ground under the pill, so the button's rule stops at it. */
		tag: { backgroundColor: 'var(--background-surface)' },
		/** Over the rule, its end where a nested button's corner visibly bends, by `--corner-reach`. */
		place: {
			top: '-0.625rem',
			// held, a radius worked out from the container's, which no step writes
			right:
				'calc(max(var(--radius-control), calc(var(--outer-radius, 0px) - var(--inset, 0px))) * var(--corner-reach, 1))',
		},
	});
</script>

<span {...framed('pointer-events-none absolute flex rounded-full', styles.tag, styles.place)}>
	<Pill strong>{@render children()}</Pill>
</span>
