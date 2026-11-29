<script lang="ts">
	/** Two fields side by side in a card, the second under the first once the room runs out. */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { framed } from '../../../styles/src/framed.js';

	let { children }: { children: Snippet } = $props();

	const styles = stylex.create({
		pair: { gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))' },
	});
</script>

<div {...framed('grid items-start gap-4', styles.pair)}>{@render children()}</div>
