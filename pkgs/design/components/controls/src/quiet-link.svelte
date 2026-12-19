<script lang="ts">
	/**
	 * A link read as plain words until pointed at, then washed as a button is, raised over a card's
	 * own link so the card gives way to it. bits-ui draws it.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Button } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';

	let {
		href,
		label,
		strong = false,
		flush = false,
		cut = false,
		nested = false,
		children,
	}: {
		href: string;
		/** What it opens, for assistive technology, where its words are a count. */
		label?: string;
		/** A name's ink and weight, as a card's title is. */
		strong?: boolean;
		/** Its words where plain words stand, its wash a line high and just past them at the sides. */
		flush?: boolean;
		/** Kept to one line, its words cut short with an ellipsis where they run past its room. */
		cut?: boolean;
		/** Sitting in its container's corner, concentric, keeping the squircle where `squircle`. */
		nested?: boolean | 'squircle';
		children: Snippet;
	} = $props();

	const corner = $derived(
		nested === 'squircle'
			? 'rounded-nested-squircle'
			: nested
				? 'rounded-nested'
				: flush
					? 'rounded-chip'
					: 'rounded-control',
	);

	const styles = stylex.create({
		link: {
			paddingBlock: '0.25rem',
			paddingInline: '0.5rem',
			backgroundColor: {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-default)' },
				':active': 'var(--interaction-default)',
			},
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			fontSize: fontSize.label,
			fontVariantNumeric: 'tabular-nums',
		},
		strong: {
			minWidth: 0,
			color: 'var(--foreground-strong)',
			fontSize: fontSize.body,
			fontWeight: fontWeight.semibold,
		},
		cut: { minWidth: 0, maxWidth: '100%' },
		flush: {
			paddingBlock: 0,
			paddingInline: '0.25rem',
			marginInline: '-0.25rem',
		},
	});
</script>

<Button.Root
	{href}
	aria-label={label}
	{...framed(
		`relative z-1 inline-flex items-center gap-1.5 ${corner}`,
		styles.link,
		strong && styles.strong,
		flush && styles.flush,
		cut && styles.cut,
	)}
>
	{#if cut}
		<span class="min-w-0 truncate">{@render children()}</span>
	{:else}
		{@render children()}
	{/if}
</Button.Root>
