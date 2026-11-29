<script lang="ts">
	/**
	 * A word said about a thing beside its name, a role or that it is the default, in a pill, a mark
	 * before the word where one is given. `tone` says a state in its status color.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		strong = false,
		tone,
		children,
	}: {
		strong?: boolean;
		tone?: 'success' | 'warning' | 'info' | 'critical';
		children: Snippet;
	} = $props();

	const styles = stylex.create({
		pill: {
			// As much room beside the words as the height leaves above and below them, and beside a
			// leading mark as above and below it, so a round one sits evenly ringed.
			paddingInlineEnd: '0.375rem',
			paddingInlineStart: { default: '0.375rem', ':has(> :first-child)': '0.25rem' },
			borderColor: 'var(--border-default)',
			color: 'var(--foreground-muted)',
			fontSize: fontSize.caption,
			fontWeight: fontWeight.medium,
		},
		strong: {
			borderColor: 'transparent',
			// The contract's blue as it is, on a thin wash of itself.
			backgroundColor: 'color-mix(in oklab, var(--status-info) var(--mix-subtle), transparent)',
			color: 'var(--status-info)',
		},
		/** Green said as the blue is, on a thin wash of itself. */
		success: {
			borderColor: 'transparent',
			backgroundColor: 'color-mix(in oklab, var(--status-success) var(--mix-subtle), transparent)',
			color: 'var(--status-success)',
		},
		/** Blue said as the green is, the contract's information. */
		info: {
			borderColor: 'transparent',
			backgroundColor: 'color-mix(in oklab, var(--status-info) var(--mix-subtle), transparent)',
			color: 'var(--status-info)',
		},
		/** Red said as the green is, for what has gone wrong. */
		critical: {
			borderColor: 'transparent',
			backgroundColor: 'color-mix(in oklab, var(--status-critical) var(--mix-subtle), transparent)',
			color: 'var(--status-critical)',
		},
		/** Yellow reads faint on a light ground, so there it is deepened toward the ink. */
		warning: {
			borderColor: 'transparent',
			backgroundColor: 'color-mix(in oklab, var(--status-warning) var(--mix-muted), transparent)',
			color: {
				default: 'var(--status-warning)',
				':is([data-theme=light] *)':
					'color-mix(in oklab, var(--status-warning), var(--foreground-strong) var(--mix-strong))',
			},
		},
	});
</script>

<span
	{...framed(
		'inline-flex h-5 shrink-0 items-center gap-1 rounded-full border whitespace-nowrap',
		styles.pill,
		strong && styles.strong,
		tone !== undefined && styles[tone],
	)}
>
	{@render children()}
</span>
