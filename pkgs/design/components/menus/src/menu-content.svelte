<script lang="ts">
	/**
	 * Every menu's panel, the surface ruled and shadowed with its rows edge to edge, unfolding from
	 * where it opens. bits-ui holds its keys, focus and dismissal, and ./menu-row.svelte its rows.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { DropdownMenu } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { unfold } from '@canmi/kit/motion';
	import { framed } from '../../../styles/src/framed.js';
	import { fontSize } from '../../../scale/src/scale.stylex.js';
	import { WINDOW_INSET } from '../../../styles/src/spacing.js';
	import { scrolling } from '../../../styles/src/scrolling.js';

	let {
		label,
		side = 'bottom',
		align = 'start',
		sideOffset = 6,
		ref = $bindable(null),
		sub = false,
		matched = false,
		children,
	}: {
		/** What the menu is of, for assistive technology. */
		label: string;
		/** Which side of what opened it the menu stands on. */
		side?: 'top' | 'bottom';
		align?: 'start' | 'end';
		sideOffset?: number;
		/** The panel itself, for what opened it to measure. */
		ref?: HTMLElement | null;
		/** A row's own menu, opening beside it, drawn as every panel is. */
		sub?: boolean;
		/** Opened by a field, as wide as it at least and `MATCHED_REACH` times it at most. */
		matched?: boolean;
		children: Snippet;
	} = $props();

	/** How far a panel's first row stands inside its edge, its padding and its rule. */
	const ROW_INSET = 5;
	/** How much wider than its field a field's menu may grow before its rows are cut short. */
	const MATCHED_REACH = 1.5;
	/** The least share of the room both sides hold that keeps a menu below, scrolling. */
	const BELOW_LEAST = 0.3;

	/** Where a menu set below stands once open, and how tall it may grow there. */
	let placed = $state<{ side: 'top' | 'bottom'; room: number } | undefined>();

	/**
	 * Measures the room either side of what opened the menu, keeping it below and scrolling unless
	 * the room below is under `BELOW_LEAST` of both, as a flip would turn it up whenever it is cut.
	 */
	function place(node: HTMLElement) {
		const anchor = document.querySelector(`[aria-controls="${node.id}"]`);
		if (side !== 'bottom' || !anchor) return;
		const rect = anchor.getBoundingClientRect();
		const below = innerHeight - rect.bottom - sideOffset - WINDOW_INSET;
		const above = rect.top - sideOffset - WINDOW_INSET;
		const whole = node.scrollHeight + node.offsetHeight - node.clientHeight;
		const up = whole > below && below < (below + above) * BELOW_LEAST;
		placed = up ? { side: 'top', room: above } : { side: 'bottom', room: below };
		return () => (placed = undefined);
	}

	const styles = stylex.create({
		menu: {
			maxHeight: 'var(--bits-floating-available-height)',
			borderColor: 'var(--border-default)',
			backgroundColor: 'var(--background-floating)',
			boxShadow: 'var(--shadow-floating)',
			fontSize: fontSize.body,
		},
		matched: {
			minWidth: 'var(--bits-floating-anchor-width)',
			maxWidth: `min(calc(var(--bits-floating-anchor-width) * ${MATCHED_REACH}), var(--bits-floating-available-width))`,
		},
	});
</script>

<DropdownMenu.Portal>
	<!-- As wide as its longest row; a row's wash is concentric with it past its padding. -->
	{#if sub}
		<!-- Placed from its row, which stands inside the panel, so it is parted from the panel itself
			as a menu from what opened it and its first row is level with that row. -->
		<DropdownMenu.SubContent
			bind:ref
			sideOffset={sideOffset + ROW_INSET}
			align="start"
			alignOffset={-ROW_INSET}
			collisionPadding={WINDOW_INSET}
			loop
			aria-label={label}
			{...framed(
				'z-40 flex w-max flex-col overflow-y-auto rounded-panel border p-1',
				styles.menu,
				scrolling.panel,
			)}
			style="--outer-radius: var(--radius-panel); --inset: 0.3125rem"
			{@attach unfold('top left')}
		>
			{@render children()}
		</DropdownMenu.SubContent>
	{:else}
		<DropdownMenu.Content
			bind:ref
			side={placed?.side ?? side}
			{sideOffset}
			{align}
			collisionPadding={WINDOW_INSET}
			loop
			aria-label={label}
			{...framed(
				'z-40 flex w-max flex-col overflow-y-auto rounded-panel border p-1',
				styles.menu,
				scrolling.panel,
				matched && styles.matched,
			)}
			style="--outer-radius: var(--radius-panel); --inset: 0.3125rem{placed
				? `; max-height: min(var(--bits-floating-available-height), ${placed.room}px)`
				: ''}"
			{@attach place}
			{@attach unfold(
				`${(placed?.side ?? side) === 'top' ? 'bottom' : 'top'} ${align === 'end' ? 'right' : 'left'}`,
			)}
		>
			{@render children()}
		</DropdownMenu.Content>
	{/if}
</DropdownMenu.Portal>
