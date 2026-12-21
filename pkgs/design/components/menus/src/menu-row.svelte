<script lang="ts">
	/**
	 * One row of a menu, a link or a choice, with a mark's column on each side of its words so every
	 * row's words start at one edge, the left one drawn only in a menu where some row marks it.
	 * A rule over it parts it from the rows above and takes no room.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { pointer } from '../../../scale/src/scale.stylex.js';
	import { DropdownMenu } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import Icon from '../../icon/src/icon.svelte';
	import type { IconComponent } from '../../icon/src/optics.js';
	import { framed } from '../../../styles/src/framed.js';
	import CheckIcon from '@tabler/icons-svelte-runes/icons/check';
	import ChevronRightIcon from '@tabler/icons-svelte-runes/icons/chevron-right';
	import ConfirmWords from '../../controls/src/confirm-words.svelte';
	import MenuContent from './menu-content.svelte';
	import { copier } from '@canmi/kit/behavior/copier';

	let {
		href,
		newTab = false,
		onselect,
		lead,
		trail,
		leading,
		trailing,
		ruled = false,
		current = false,
		copy,
		confirm,
		armedWords,
		stay = false,
		sub,
		subLabel = 'More',
		children,
	}: {
		/** Where it leads, else it chooses through `onselect`. */
		href?: string;
		/** Opens `href` in a new tab, kept from the page that opened it. */
		newTab?: boolean;
		onselect?: () => void;
		/** The left column's mark. */
		lead?: IconComponent;
		/** The right column's mark. */
		trail?: IconComponent;
		/** The left column drawn whole, as a face, in place of `lead`. */
		leading?: Snippet;
		/** The right column drawn whole, as marks side by side, in place of `trail`. */
		trailing?: Snippet;
		ruled?: boolean;
		/** The choice it stands for is the one open. */
		current?: boolean;
		/**
		 * Text the row copies, the menu kept open and its mark a check for a moment, as a settings
		 * copy field's is, in place of choosing through `onselect`.
		 */
		copy?: string;
		/**
		 * Asks a second choice before `onselect` runs, the first keeping the menu open and turning the
		 * row's words to Confirm in this tone, by ./confirm-words.svelte.
		 */
		confirm?: 'warning' | 'critical';
		/** What an armed row says in place of Confirm, as the second choice does something else. */
		armedWords?: string;
		/** Keeps the menu open once chosen, as the row turns it to another list. */
		stay?: boolean;
		/** Rows of its own menu, opened beside it, in place of choosing; marked by a chevron. */
		sub?: Snippet;
		/** What its own menu is of, for assistive technology. */
		subLabel?: string;
		children: Snippet;
	} = $props();

	const copying = copier();
	let armed = $state(false);

	/** Runs `onselect` on a second choice once `confirm` asks, the first only arming the row. */
	function choose(event: Event) {
		if (confirm !== undefined && !armed) {
			event.preventDefault();
			armed = true;
			return;
		}
		onselect?.();
	}
	/** Copies `copy` and keeps the menu open, its mark a check for a moment. */
	async function write(event: Event) {
		event.preventDefault();
		if (copy !== undefined) await copying.write(copy);
	}

	const styles = stylex.create({
		row: {
			// A mark as tall as ever and two thirds of a full row's room between one and the next, or
			// half of it in a dense group, ./menu-group.svelte.
			height: 'var(--menu-row, calc(1rem + (2.25rem - 1rem) * 2 / 3))',
			// A roving row is marked by its highlighted ground, so no ring is drawn around it.
			outline: 'none',
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
				':focus-visible': 'var(--foreground-strong)',
			},
			backgroundColor: {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-default)' },
				':active': 'var(--interaction-default)',
				':focus-visible': 'var(--interaction-default)',
			},
		},
		current: { color: 'var(--foreground-strong)' },
		/** Asking for the second choice, its words and mark in the tone on the ground as it was. */
		warning: {
			color: {
				default: 'var(--status-warning)',
				':is([data-theme=light] *)':
					'color-mix(in oklab, var(--status-warning), var(--foreground-strong) var(--mix-strong))',
			},
		},
		critical: { color: 'var(--status-critical)' },
		rule: { backgroundColor: 'var(--border-subtle)' },
		/** The left column, gone from a menu none of whose rows marks it, as plain choices. */
		lead: {
			display: { default: 'flex', ':is([role=menu]:not(:has([data-lead-marked])) *)': 'none' },
		},
	});
	const row = $derived(
		framed(
			'relative flex shrink-0 cursor-pointer items-center gap-2.5 rounded-nested-squircle px-1.5',
			styles.row,
			current && styles.current,
			armed && confirm !== undefined && styles[confirm],
		),
	);
</script>

{#snippet column(icon: IconComponent | undefined)}
	<span aria-hidden="true" class="flex w-4 shrink-0 justify-center">
		{#if icon}<Icon {icon} size={16} />{/if}
	</span>
{/snippet}

<!-- A row that copies holds its column for the check it shows once copied. -->
{#snippet leadColumn(icon: IconComponent | undefined)}
	<span
		aria-hidden="true"
		data-lead-marked={icon || leading || copy !== undefined ? '' : undefined}
		{...framed('w-4 shrink-0 justify-center', styles.lead)}
	>
		{#if leading}{@render leading()}{:else if icon}<Icon {icon} size={16} />{/if}
	</span>
{/snippet}

{#snippet body()}
	{#if ruled}<span aria-hidden="true" {...framed('absolute start-0 end-0 top-0 h-px', styles.rule)}
		></span>{/if}
	{@render leadColumn(copying.done ? CheckIcon : lead)}
	<span class="min-w-0 grow truncate">
		{#if confirm}<ConfirmWords {armed} words={armedWords}>
				{@render children()}
			</ConfirmWords>{:else}{@render children()}{/if}
	</span>
	<!-- An empty right column takes no room, so a row ends as far past its words as it begins. -->
	{#if trailing}
		<span class="flex shrink-0 items-center gap-1.5">{@render trailing()}</span>
	{:else if trail}
		{@render column(trail)}
	{/if}
{/snippet}

<span aria-live="polite" class="sr-only">
	{copying.done ? 'Copied.' : armed ? 'Choose again to confirm.' : ''}
</span>

{#if sub}
	<DropdownMenu.Sub>
		<DropdownMenu.SubTrigger {...row}>
			{@render leadColumn(lead)}
			<span class="min-w-0 grow truncate">{@render children()}</span>
			{@render column(ChevronRightIcon)}
		</DropdownMenu.SubTrigger>
		<MenuContent label={subLabel} sub>{@render sub()}</MenuContent>
	</DropdownMenu.Sub>
{:else if href}
	<DropdownMenu.Item>
		{#snippet child({ props })}
			<a
				{...props}
				{href}
				target={newTab ? '_blank' : undefined}
				rel={newTab ? 'noopener noreferrer' : undefined}
				aria-current={current ? 'page' : undefined}
				{...row}
			>
				{@render body()}
			</a>
		{/snippet}
	</DropdownMenu.Item>
{:else}
	<DropdownMenu.Item onSelect={copy === undefined ? choose : write} closeOnSelect={!stay} {...row}>
		{@render body()}
	</DropdownMenu.Item>
{/if}
