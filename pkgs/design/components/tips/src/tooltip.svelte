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
		side = 'top',
		disabled = false,
		held,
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
		/** Which side of what holds it the label stands on, `right` a step smaller, beside an icon. */
		side?: 'top' | 'right';
		/** Saying nothing for now, as what holds it shows its name itself. */
		disabled?: boolean;
		/** What holds it where that is no button, as a link, given the props it spreads on it. */
		held?: Snippet<[Record<string, unknown>]>;
		/** What its own button holds. */
		children?: Snippet;
	} & Omit<Tooltip.TriggerProps, 'children' | 'child'> = $props();

	/** What a holder of its own spreads, less what is a button's alone. */
	function spread(props: Record<string, unknown>): Record<string, unknown> {
		const { type: _type, disabled: _disabled, ...others } = props;
		return others;
	}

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
		/** Beside an icon of a folded sidebar, where the name alone is said. */
		small: { fontSize: fontSize.caption },
		tip: { fontWeight: fontWeight.medium },
		detail: { color: 'var(--foreground-muted)' },
		/** Its point's ground, laid over the label's rule where the two meet. */
		ground: { fill: 'var(--background-surface)' },
		/** The rule turning out along the point, a band that never lies over the label's own. */
		rule: { fill: 'var(--border-default)' },
	});
</script>

<Tooltip.Provider
	delayDuration={instant ? 0 : 150}
	skipDelayDuration={instant ? 0 : 300}
	disableHoverableContent={instant}
>
	<Tooltip.Root {disabled}>
		{#if held}
			<Tooltip.Trigger {...rest}>
				{#snippet child({ props })}{@render held(spread(props))}{/snippet}
			</Tooltip.Trigger>
		{:else}
			<Tooltip.Trigger type="button" {...rest}>{@render children?.()}</Tooltip.Trigger>
		{/if}
		<Tooltip.Portal>
			<!-- The label stands in a box with no rule, as the point is placed from the box's edge. -->
			<Tooltip.Content {side} sideOffset={side === 'right' ? 0 : 4} class="z-50">
				<div
					{...framed(
						`flex max-w-112 flex-col items-center border text-center ${side === 'right' ? 'rounded-chip px-1.5 py-0.5' : 'rounded-control px-2 py-1'}`,
						styles.label,
						side === 'right' && styles.small,
					)}
				>
					<span {@attach snug} {...framed('text-balance', styles.tip)}>{tip}</span>
					{#if detail}<span {@attach snug} {...framed('text-balance', styles.detail)}>
							{detail}
						</span>{/if}
				</div>
				<!-- Its base at 0 on the label's edge, the rule's inner side at -1, its tip at 4. -->
				<Tooltip.Arrow>
					<svg width="10" height="4" viewBox="0 0 10 4" class="block overflow-visible">
						<path
							d="M.793 -1 L.379 0 L3.939 3.561 A1.5 1.5 0 0 0 6.061 3.561 L9.621 0 L9.207 -1 Z"
							{...stylex.attrs(styles.ground)}
						/>
						<path
							d="M.793 -1 L.379 0 L3.939 3.561 A1.5 1.5 0 0 0 6.061 3.561 L9.621 0 L9.207 -1 L5.354 2.853 A.5 .5 0 0 1 4.646 2.853 Z"
							{...stylex.attrs(styles.rule)}
						/>
					</svg>
				</Tooltip.Arrow>
			</Tooltip.Content>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
