<script lang="ts">
	/**
	 * A row's box in a table, ticked to choose it, its words told to assistive technology alone; a
	 * press on it chooses and never opens its row.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Checkbox } from 'bits-ui';
	import CheckIcon from '@tabler/icons-svelte-runes/icons/check';
	import MinusIcon from '@tabler/icons-svelte-runes/icons/minus';
	import { duration } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		label,
		checked,
		indeterminate = false,
		early,
		choosable,
		onchange,
	}: {
		label: string;
		checked: boolean;
		/** Some of what it stands for ticked and some not, as a box choosing every row. */
		indeterminate?: boolean;
		/**
		 * Drawn as the head's script marks it until the table reads what was kept chosen, a row's
		 * box by `--chosen` and the box choosing every row by `--chosen-all` and `--chosen-some`.
		 */
		early?: 'row' | 'all';
		/** How many rows the box choosing every row stands for, as the head's script compares. */
		choosable?: number;
		onchange: (checked: boolean) => void;
	} = $props();

	const styles = stylex.create({
		box: {
			borderColor: {
				default: 'var(--border-strong)',
				':is([data-state=checked],[data-state=indeterminate])': 'var(--interaction-focus)',
			},
			backgroundColor: {
				default: 'var(--background-surface)',
				':is([data-state=checked],[data-state=indeterminate])': 'var(--interaction-focus)',
			},
			color: 'var(--foreground-on-status)',
			transitionProperty: 'background-color, border-color',
			transitionDuration: duration.base,
		},
		/** Filled as the head's script marks it, the ink it names standing over the box's own. */
		kept: {
			borderColor: 'var(--tick, var(--tick-some, var(--border-strong)))',
			backgroundColor: 'var(--tick, var(--tick-some, var(--background-surface)))',
		},
		/** A mark drawn where the head's script shows it. */
		shown: { display: 'var(--shown, none)' as 'none' },
	});

	/** Whether the box stands as the head's script marks it, nothing chosen by the table yet. */
	const marked = $derived(early !== undefined && !checked && !indeterminate);
	const TICK = 'var(--interaction-focus)';
	/** The ink each mark the head's script may set fills the box in. */
	const keptTick = $derived(
		early === 'all'
			? `--tick: var(--chosen-all) ${TICK}; --tick-some: var(--chosen-some) ${TICK}`
			: `--tick: var(--chosen) ${TICK}`,
	);
</script>

<!-- The whole cell chooses, its box too small a mark to aim a press at alone. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<span
	class="-m-3 flex cursor-pointer p-3"
	onclick={(event) => {
		event.stopPropagation();
		if (!(event.target as Element).closest('button')) onchange(!checked);
	}}
>
	<Checkbox.Root
		aria-label={label}
		{checked}
		{indeterminate}
		onCheckedChange={onchange}
		data-choosable={early === 'all' ? choosable : undefined}
		style={marked ? keptTick : undefined}
		{...framed(
			'flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-chip border border-solid p-0',
			styles.box,
			marked && styles.kept,
		)}
	>
		{#snippet children({ checked: ticked, indeterminate: some })}
			{#if some}<MinusIcon size={12} stroke={3} />{:else if ticked}<CheckIcon
					size={12}
					stroke={3}
				/>{:else if marked}
				<span
					{...stylex.attrs(styles.shown)}
					style:--shown="var({early === 'all' ? '--chosen-all' : '--chosen'}) flex"
				>
					<CheckIcon size={12} stroke={3} />
				</span>
				{#if early === 'all'}
					<span {...stylex.attrs(styles.shown)} style:--shown="var(--chosen-some) flex">
						<MinusIcon size={12} stroke={3} />
					</span>
				{/if}
			{/if}
		{/snippet}
	</Checkbox.Root>
</span>
