<script lang="ts" generics="T extends string">
	/**
	 * One of a few choices, as rows standing apart on the card's own ground, each by what leads it
	 * and its name: a check stands at the end of the one saved, and what leads a pick not saved yet
	 * is ringed in the accent, the rest in their own rule, so a pick shows only while it waits. By
	 * bits-ui's radio group, arrows moving between rows.
	 */
	import * as stylex from '@stylexjs/stylex';
	import CheckIcon from '@tabler/icons-svelte-runes/icons/check';
	import { RadioGroup } from 'bits-ui';
	import type { StyleXStyles } from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { duration, fontSize, pointer, ring } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		label,
		name,
		value = $bindable(),
		saved,
		options,
		lead,
		apart = false,
	}: {
		/** What the group is called aloud. */
		label: string;
		name: string;
		/** The one picked. */
		value: T;
		/** The one in force, checked, none where nothing is kept yet. */
		saved?: T;
		/** Each choice, one `closed` offered but not to be picked yet. */
		options: readonly { value: T; label: string; closed?: boolean; detail?: string }[];
		/** What stands before a row's name, as a flag, drawing the ring it is given on its own edge. */
		lead?: Snippet<[T, StyleXStyles]>;
		/** Whether the lead is a bare mark, ringed only while picked, across a gap. */
		apart?: boolean;
	} = $props();

	/** What rings a row's lead, by whether it is picked and not saved yet. */
	const ringOf = (waiting: boolean): StyleXStyles =>
		apart ? [styles.bare, waiting && styles.ringed] : waiting ? styles.picked : styles.lead;

	const styles = stylex.create({
		row: {
			backgroundColor: 'transparent',
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
				':is([data-state=checked])': 'var(--foreground-strong)',
			},
			outline: {
				default: 'none',
				':focus-visible': `var(--focus-ring-suppress, ${ring.bold} solid var(--interaction-focus))`,
			},
			transitionProperty: 'color',
			transitionDuration: duration.base,
		},
		/** The lead, in its own rule at rest. */
		lead: {
			boxShadow: `0 0 0 ${ring.rest} var(--border-default)`,
			transitionProperty: 'box-shadow',
			transitionDuration: duration.base,
		},
		/** The lead of a pick not saved yet, ringed flush in the accent, the check on the saved. */
		picked: {
			boxShadow: `0 0 0 ${ring.bold} var(--interaction-focus)`,
			transitionProperty: 'box-shadow',
			transitionDuration: duration.base,
		},
		/** A bare lead at rest, its ring drawn in no color so a pick moves nothing. */
		bare: {
			outline: `${ring.bold} solid transparent`,
			outlineOffset: ring.offset,
			transitionProperty: 'outline-color',
			transitionDuration: duration.base,
		},
		/** A bare lead picked and not saved yet, the accent standing apart from it. */
		ringed: { outlineColor: 'var(--interaction-focus)' },
		check: { color: 'var(--foreground-strong)' },
		/** What a choice comes to, as an address, faint after its name. */
		detail: { color: 'var(--foreground-subtle)', fontSize: fontSize.label },
		/** A choice not open yet, its words faint and the pointer told it cannot be pressed. */
		closed: {
			color: 'var(--foreground-subtle)',
			cursor: 'not-allowed',
		},
	});
</script>

<RadioGroup.Root
	aria-label={label}
	orientation="vertical"
	{name}
	bind:value
	class="flex flex-col gap-0.5"
>
	{#each options as option (option.value)}
		<RadioGroup.Item
			value={option.value}
			disabled={option.closed}
			{...framed(
				`flex h-8 items-center gap-2 rounded-field px-1 text-left ${option.closed ? '' : 'cursor-pointer'}`,
				styles.row,
				option.closed && styles.closed,
			)}
		>
			{#if lead}{@render lead(option.value, ringOf(option.value === value && value !== saved))}{/if}
			<span class="min-w-0 truncate {option.detail ? 'shrink-0' : 'grow'}">{option.label}</span>
			{#if option.detail}
				<span {...framed('min-w-0 grow truncate', styles.detail)}>{option.detail}</span>
			{/if}
			{#if saved === option.value}
				<CheckIcon size={16} aria-label="Saved" {...framed('shrink-0', styles.check)} />
			{/if}
		</RadioGroup.Item>
	{/each}
</RadioGroup.Root>
