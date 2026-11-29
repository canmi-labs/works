<script lang="ts">
	/**
	 * The keys a field answers to, drawn at its end for a sighted reader alone, in the system's own
	 * face so ⌘ is the Mac's glyph, each key half a space from the next.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let { keys }: { keys: readonly string[] } = $props();

	const styles = stylex.create({
		hint: {
			borderColor: 'var(--border-default)',
			color: 'var(--foreground-muted)',
			fontFamily: 'system-ui, -apple-system, sans-serif',
			fontSize: fontSize.caption,
			lineHeight: 1,
		},
	});
</script>

<!-- A field sets its end inset from this height, so the hint stands as far from each edge. -->
<kbd
	aria-hidden="true"
	{...framed(
		'inline-flex h-5 min-w-5 shrink-0 items-center justify-center gap-x-0.5 rounded-chip border px-1 whitespace-nowrap',
		styles.hint,
	)}
>
	{#each keys as key, index (index)}<span>{key}</span>{/each}
</kbd>
