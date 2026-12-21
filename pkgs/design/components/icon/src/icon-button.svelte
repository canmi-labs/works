<script lang="ts">
	/**
	 * A button that is only an icon, its `label` its name and its hover. `ghost` has no ground of its
	 * own and rises on hover, for a bar's own controls; `bare` never has one and only darkens on
	 * hover, its icon given a size larger, 22px; `framed` is ruled and filled, for a control set
	 * apart from what is around it. Each is square or round, and with an `href` it is a link. A
	 * `filled` icon, where given, stands in for the icon while hovered or pressed.
	 * See lib's spec/design/components.md, "An icon button".
	 */
	import * as stylex from '@stylexjs/stylex';
	import { borderWidth, duration, pointer } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	let {
		label,
		variant = 'ghost',
		size = 'md',
		shape = 'square',
		href,
		external = false,
		type = 'button',
		children,
		filled,
		...rest
	}: {
		label: string;
		variant?: 'ghost' | 'bare' | 'framed';
		/** `xs` is 1.5rem square, beside a list's compact buttons, `sm` 1.75rem, `md` 2rem. */
		size?: 'xs' | 'sm' | 'md';
		/** `square` has the corner every square has; `circle` is round. */
		shape?: 'square' | 'circle';
		href?: string;
		/** A link that leaves the app, opened beside it. */
		external?: boolean;
		children: Snippet;
		/** The icon's filled form, drawn in its place on hover. */
		filled?: Snippet;
	} & HTMLButtonAttributes = $props();

	/** A square's corner as every square's is, a circle round. */
	const CORNERS = { square: 'rounded-icon', circle: 'rounded-full' } as const;

	const styles = stylex.create({
		base: {
			transitionProperty: 'color, background-color, box-shadow',
			transitionDuration: duration.base,
		},
		xs: { width: '1.5rem', height: '1.5rem' },
		sm: { width: '1.75rem', height: '1.75rem' },
		md: { width: '2rem', height: '2rem' },
		ghost: {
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
		},
		bare: {
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
		},
		// Set into what it stands on, on the page's base, and ruled by a shadow rather than a border,
		// so the rule takes no room and the button is exactly its size; the hover lays the strong rank
		// over it and leaves the rule.
		framed: {
			backgroundColor: {
				default: 'var(--background-base)',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-strong)' },
				':active': 'var(--interaction-strong)',
			},
			boxShadow: `0 0 0 ${borderWidth.hairline} var(--border-default)`,
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
		},
	});
	const kind = $derived(
		framed(
			`group inline-flex shrink-0 cursor-pointer items-center justify-center ${CORNERS[shape]}`,
			styles.base,
			styles[size],
			styles[variant],
		).class,
	);
</script>

{#snippet icon()}
	{#if filled}
		<span class="flex group-hover:hidden group-active:hidden">{@render children()}</span>
		<span class="hidden group-hover:flex group-active:flex">{@render filled()}</span>
	{:else}
		{@render children()}
	{/if}
{/snippet}

{#if href}
	<a
		{href}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener' : undefined}
		aria-label={label}
		title={label}
		class={kind}
	>
		{@render icon()}
	</a>
{:else}
	<button {type} {...rest} aria-label={label} title={label} class={kind}>
		{@render icon()}
	</button>
{/if}
