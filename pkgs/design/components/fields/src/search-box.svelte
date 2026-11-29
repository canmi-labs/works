<script lang="ts">
	/**
	 * A field that narrows what a page lists as it is typed into, its icon inside, named for
	 * assistive technology by `label`. It washes whole under a pointer, and its rule lights only
	 * while it takes typing. Its `keys`, `/` unless given, pressed outside any field bring focus
	 * here, by ./keys.ts. Escape empties it, and once empty lets it go.
	 */
	import * as stylex from '@stylexjs/stylex';
	import SearchIcon from '@tabler/icons-svelte-runes/icons/search';
	import Icon from '../../icon/src/icon.svelte';
	import { borderWidth, fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { box } from './box.js';
	import KeyHint from './key-hint.svelte';
	import { bare, shortcut, type Shortcut } from './keys.js';

	let {
		label,
		placeholder,
		value = $bindable(''),
		keys = { matches: bare('/'), names: ['/'], aria: '/' },
	}: {
		label: string;
		placeholder?: string;
		value?: string;
		keys?: Shortcut;
	} = $props();

	// Its own id, as every field has one, so the browser's autofill audit finds it named.
	const id = $props.id();
	let input: HTMLInputElement | undefined = $state();
	let focused = $state(false);

	const styles = stylex.create({
		field: {
			// Each end as far from the side as from the top, the icon 14px and the hint 1.25rem tall.
			paddingInlineStart: `calc((2rem - 14px) / 2 - ${borderWidth.hairline})`,
			paddingInlineEnd: `calc((2rem - 1.25rem) / 2 - ${borderWidth.hairline})`,
		},
		input: {
			fontSize: fontSize.label,
			// Escape empties it, so the browser's own cross is not drawn twice over.
			'::-webkit-search-cancel-button': { appearance: 'none' },
		},
	});
</script>

<label
	{@attach shortcut(keys.matches, () => input?.focus())}
	{...framed(
		'flex h-8 w-full cursor-text items-center gap-2 rounded-control',
		box.frame,
		styles.field,
		focused && box.live,
	)}
>
	<span class="flex shrink-0"><Icon icon={SearchIcon} size={14} /></span>
	<input
		bind:this={input}
		bind:value
		{id}
		type="search"
		aria-label={label}
		aria-keyshortcuts={keys.aria}
		{placeholder}
		autocomplete="off"
		spellcheck="false"
		onfocus={() => (focused = true)}
		onblur={() => (focused = false)}
		onkeydown={(event) => {
			if (event.key !== 'Escape') return;
			if (value === '') input?.blur();
			else value = '';
		}}
		{...framed('h-full min-w-0 grow border-0 p-0', box.input, styles.input)}
	/>
	{#if !focused}<KeyHint keys={keys.names} />{/if}
</label>
