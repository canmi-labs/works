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

	let {
		label,
		side = 'bottom',
		align = 'start',
		sideOffset = 6,
		ref = $bindable(null),
		sub = false,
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
		children: Snippet;
	} = $props();

	/** How far a panel's first row stands inside its edge, its padding and its rule. */
	const ROW_INSET = 5;

	const styles = stylex.create({
		menu: {
			maxHeight: 'var(--bits-floating-available-height)',
			borderColor: 'var(--border-default)',
			backgroundColor: 'var(--background-surface)',
			boxShadow: '0 4px 12px rgb(0 0 0 / 0.12), 0 1px 3px rgb(0 0 0 / 0.08)',
			fontSize: fontSize.body,
			scrollbarWidth: 'none',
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
			{...framed('z-40 flex w-max flex-col overflow-y-auto rounded-panel border p-1', styles.menu)}
			style="--outer-radius: var(--radius-panel); --inset: 0.3125rem"
			{@attach unfold('top left')}
		>
			{@render children()}
		</DropdownMenu.SubContent>
	{:else}
		<DropdownMenu.Content
			bind:ref
			{side}
			{sideOffset}
			{align}
			collisionPadding={WINDOW_INSET}
			loop
			aria-label={label}
			{...framed('z-40 flex w-max flex-col overflow-y-auto rounded-panel border p-1', styles.menu)}
			style="--outer-radius: var(--radius-panel); --inset: 0.3125rem"
			{@attach unfold(`${side === 'top' ? 'bottom' : 'top'} ${align === 'end' ? 'right' : 'left'}`)}
		>
			{@render children()}
		</DropdownMenu.Content>
	{/if}
</DropdownMenu.Portal>
