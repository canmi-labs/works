<script lang="ts">
	/**
	 * A text field in a ./card.svelte, ../fields/field.svelte with a button at its end that puts
	 * back `saved` once the value differs, or with `clears` empties it, as some settings want.
	 */
	import * as stylex from '@stylexjs/stylex';
	import ArrowBackUpIcon from '@tabler/icons-svelte-runes/icons/arrow-back-up';
	import XIcon from '@tabler/icons-svelte-runes/icons/x';
	import { Button } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import Icon from '../../icon/src/icon.svelte';
	import Field from './field.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { quiet } from '../../settings/src/look.js';

	let {
		label,
		name,
		value = $bindable(''),
		saved,
		clears = false,
		note,
		problem,
		readonly = false,
		maxlength,
		placeholder,
		mono = false,
		labelHidden = false,
		vacant,
		offered = false,
		keptAs,
		optional = false,
		glides = false,
		secret = false,
		trail,
	}: {
		label: string;
		/** The form field the value is posted as. */
		name: string;
		value?: string;
		/** What is saved, which the button puts back. */
		saved: string;
		/** Empties the field rather than putting back what is saved. */
		clears?: boolean;
		/** Its rule, which the card's foot shows while it is typed into. */
		note?: string;
		/** What is wrong with the value, which the card's foot says, the field marked invalid. */
		problem?: string;
		readonly?: boolean;
		maxlength?: number;
		placeholder?: string;
		/** In the mono face, as a domain is. */
		mono?: boolean;
		/** Told to assistive technology alone, where its card names the one thing it holds. */
		labelHidden?: boolean;
		/** What it shows empty until entered, as ../fields/field.svelte draws it. */
		vacant?: Snippet;
		/** Drawn as its offer though it holds a value, as ../fields/field.svelte has it. */
		offered?: boolean;
		/** The query the page keeps the value in, as ../fields/field.svelte reads it. */
		keptAs?: string;
		/** Saved empty as well, as a nickname taken away, where the browser would refuse it. */
		optional?: boolean;
		/** Its offer's words slide to its placeholder, as ../fields/field.svelte has it. */
		glides?: boolean;
		/** Hidden as it is typed, as a pasted key's secret is. */
		secret?: boolean;
		/** Muted words that follow what is typed, as ./field.svelte draws them. */
		trail?: string;
	} = $props();

	let input: HTMLInputElement | undefined = $state();
	const target = $derived(clears ? '' : saved);
	const away = $derived(!readonly && value !== target);
</script>

<Field
	{label}
	{name}
	bind:value
	bind:input
	{saved}
	invalid={problem !== undefined}
	{readonly}
	{placeholder}
	{mono}
	{labelHidden}
	{vacant}
	{offered}
	{glides}
	{keptAs}
	{trail}
	spellcheck="false"
	type={secret ? 'password' : 'text'}
	data-note={note}
	{maxlength}
	required={!optional}
	autocomplete="off"
>
	{#snippet end()}
		{#if away}
			<Button.Root
				type="button"
				aria-label={clears
					? `Clear ${label.toLowerCase()}`
					: `Put back the saved ${label.toLowerCase()}`}
				onclick={() => {
					value = target;
					input?.focus();
				}}
				{...framed(
					'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-icon',
					quiet.button,
				)}
			>
				<Icon icon={clears ? XIcon : ArrowBackUpIcon} size={16} />
			</Button.Root>
		{/if}
	{/snippet}
</Field>
