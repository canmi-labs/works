<script lang="ts">
	/**
	 * A code of `length` digits, or letters and digits, in a ./card.svelte, offered empty as
	 * ../fields/field.svelte offers a field, and once entered drawn as a cell a character. bits-ui's
	 * PinInput keeps one real input under the cells, so a whole code pasted or filled in by the
	 * browser lands at once, its own characters alone.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Label, PinInput } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { box } from './box.js';

	let {
		label,
		labelHidden = false,
		value = $bindable(''),
		length = 6,
		note,
		problem,
		vacant,
		large = false,
		letters = false,
	}: {
		label: string;
		/** Told to assistive technology alone, where its card names the one thing it holds. */
		labelHidden?: boolean;
		value?: string;
		/** How many digits the code has, a cell for each. */
		length?: number;
		/** Its rule, which the card's foot shows while it is typed into. */
		note?: string;
		/** What is wrong with the code, which the card's foot says, the cells ruled in critical. */
		problem?: string;
		/** What it shows empty until entered, in a box ruled in dashes. */
		vacant?: Snippet;
		/** Cells a step larger, where the code is all a page asks. */
		large?: boolean;
		/** Letters as well as digits, drawn in capitals whatever case they are typed in. */
		letters?: boolean;
	} = $props();

	const id = $props.id();
	let focused = $state(false);
	/** Empty and not entered, where it offers itself instead of its cells. */
	const empty = $derived(vacant !== undefined && !focused && value === '');

	/** A pasted code with its spaces, dashes and words dropped, so its own characters alone land. */
	const kept = (text: string) =>
		letters ? text.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : text.replace(/\D/g, '');

	const blink = stylex.keyframes({ '0%, 100%': { opacity: 1 }, '50%': { opacity: 0 } });

	const styles = stylex.create({
		label: {
			color: 'var(--foreground-strong)',
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
		},
		/** The offer laid over the cells while they wait, its rule in dashes. */
		offered: { borderStyle: 'dashed' },
		offer: { color: 'var(--foreground-muted)', fontSize: fontSize.body },
		cell: {
			color: 'var(--foreground-strong)',
			fontFamily: 'var(--font-mono)',
			fontSize: fontSize.prose,
		},
		/** A larger cell's digit, a step up as the cell is. */
		largeCell: { fontSize: fontSize.title },
		/** A letter typed small, drawn as the capital the code holds. */
		capital: { textTransform: 'uppercase' },
		/** Waiting behind the offer, unseen until the field is entered. */
		hidden: { opacity: 0 },
		refusing: {
			borderColor:
				'color-mix(in oklab, var(--status-critical) var(--mix-strong), var(--background-base))',
		},
		caret: {
			backgroundColor: 'var(--foreground-strong)',
			animationName: { default: blink, ':is([data-motion=reduce] *)': 'none' },
			animationDuration: '1s',
			animationIterationCount: 'infinite',
			animationTimingFunction: 'steps(1)',
		},
	});
</script>

<div class="flex min-w-0 flex-col gap-2">
	<Label.Root
		for="{id}-input"
		class={labelHidden ? 'sr-only' : framed('self-start', styles.label).class}
	>
		{label}
	</Label.Root>
	<div
		data-field
		data-note={note}
		class="relative"
		onfocusin={() => (focused = true)}
		onfocusout={() => (focused = false)}
	>
		<PinInput.Root
			bind:value
			maxlength={length}
			inputId="{id}-input"
			pattern={letters ? '^[A-Za-z0-9]+$' : '^\\d+$'}
			pasteTransformer={kept}
			inputmode={letters ? 'text' : 'numeric'}
			autocomplete="one-time-code"
			aria-invalid={problem ? 'true' : undefined}
			class="flex justify-between gap-1"
		>
			{#snippet children({ cells })}
				{#each cells as cell, index (index)}
					<PinInput.Cell
						{cell}
						{...framed(
							`relative flex shrink-0 items-center justify-center rounded-icon ${
								large ? 'size-12' : 'size-10'
							}`,
							box.frame,
							styles.cell,
							large && styles.largeCell,
							letters && styles.capital,
							cell.isActive && box.live,
							problem !== undefined && styles.refusing,
							empty && styles.hidden,
						)}
					>
						{cell.char}
						{#if cell.hasFakeCaret}<span
								aria-hidden="true"
								{...framed('pointer-events-none absolute h-5 w-px', styles.caret)}
							></span>{/if}
					</PinInput.Cell>
				{/each}
			{/snippet}
		</PinInput.Root>
		{#if empty && vacant}<span
				aria-hidden="true"
				{...framed(
					'pointer-events-none absolute inset-0 flex items-center justify-center gap-2 rounded-field',
					box.frame,
					styles.offered,
					styles.offer,
				)}
			>
				{@render vacant()}
			</span>{/if}
	</div>
</div>
