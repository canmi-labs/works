<script lang="ts">
	/**
	 * A button that says what it is on pointing and on focus, in a small label above it pointing
	 * down at it, a name and a line under it, by bits-ui's tooltip. What the button holds and how it
	 * is drawn are its holder's.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Tooltip } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		tip,
		detail,
		instant = false,
		children,
		...rest
	}: {
		/** What the button is, the label's first line. */
		tip: string;
		/** A line under it, where there is more to say. */
		detail?: string;
		/**
		 * Standing among compact neighbours, it opens the moment a pointer reaches it and closes the
		 * moment it leaves, so a pointer passing along shows one label and never two at once.
		 */
		instant?: boolean;
		children: Snippet;
	} & Omit<Tooltip.TriggerProps, 'children' | 'child'> = $props();

	/**
	 * Words wrapped in balanced lines and drawn as wide as the widest, as a balanced wrap keeps the
	 * width of the unbalanced one and would leave the label wider than its words.
	 */
	function snug(node: HTMLElement) {
		const frame = requestAnimationFrame(() => {
			node.style.width = '';
			const range = document.createRange();
			range.selectNodeContents(node);
			const widest = Math.max(...[...range.getClientRects()].map(({ width }) => width));
			if (Number.isFinite(widest)) node.style.width = `${Math.ceil(widest)}px`;
		});
		return () => cancelAnimationFrame(frame);
	}

	const styles = stylex.create({
		/** The label on the theme's own surface and rule, as a menu's panel stands. */
		label: {
			borderColor: 'var(--border-default)',
			backgroundColor: 'var(--background-surface)',
			color: 'var(--foreground-strong)',
			fontSize: fontSize.label,
			boxShadow: '0 4px 12px rgb(0 0 0 / 0.12), 0 1px 3px rgb(0 0 0 / 0.08)',
		},
		tip: { fontWeight: fontWeight.medium },
		detail: { color: 'var(--foreground-muted)' },
		/** Its point, the surface filling it and the rule along its two sides. */
		point: {
			fill: 'var(--background-surface)',
			stroke: 'var(--border-default)',
		},
	});
</script>

<Tooltip.Provider
	delayDuration={instant ? 0 : 150}
	skipDelayDuration={instant ? 0 : 300}
	disableHoverableContent={instant}
>
	<Tooltip.Root>
		<Tooltip.Trigger type="button" {...rest}>{@render children()}</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Content
				side="top"
				sideOffset={4}
				{...framed(
					'z-50 flex max-w-112 flex-col items-center rounded-control border px-2 py-1 text-center',
					styles.label,
				)}
			>
				<span {@attach snug} {...framed('text-balance', styles.tip)}>{tip}</span>
				{#if detail}<span {@attach snug} {...framed('text-balance', styles.detail)}>
						{detail}
					</span>{/if}
				<!-- Drawn a unit up over the label's rule, so the point and the label read as one. -->
				<Tooltip.Arrow>
					<svg width="10" height="5" viewBox="0 0 10 5" class="block overflow-visible">
						<path d="M0 -1 L5 4 L10 -1" {...stylex.attrs(styles.point)} />
					</svg>
				</Tooltip.Arrow>
			</Tooltip.Content>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
