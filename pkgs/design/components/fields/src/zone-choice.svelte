<script lang="ts">
	/** A timezone found by typing, each beside its time of day, UTC and this device's first. */
	import * as stylex from '@stylexjs/stylex';
	import SelectorIcon from '@tabler/icons-svelte-runes/icons/selector';
	import { Combobox, mergeProps } from 'bits-ui';
	import Icon from '../../icon/src/icon.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { fontSize, pointer } from '../../../scale/src/scale.stylex.js';
	import { scrolling } from '../../../styles/src/scrolling.js';
	import { WINDOW_INSET } from '../../../styles/src/spacing.js';
	import { box } from './box.js';
	import { deviceZone, everyMinute, zoneClock, zoneGroups } from '@canmi/kit/state/zones';

	let {
		value = $bindable('UTC'),
		zones,
		disabled = false,
	}: { value?: string; zones: string[]; disabled?: boolean } = $props();

	let open = $state(false);
	let query = $state('');
	let focused = $state(false);
	let anchor: HTMLElement | null = $state(null);
	let device: string | undefined = $state();
	/** Whether the pointer moved last, rather than a key. */
	let pointing = false;
	/** The minute shown, the server's own at the first paint, as it shares the browser's clock. */
	let now = $state(Date.now());

	// Asked after hydration, as the server knows nothing of this device.
	$effect(() => {
		device = deviceZone(zones);
	});
	// Taken again at once, so a minute turning between the server's paint and this one is caught.
	$effect(() => everyMinute((at) => (now = at)));

	const items = $derived(zones.map((zone) => ({ value: zone, label: zone })));
	const groups = $derived(open ? zoneGroups(zones, query, ['UTC', device]) : []);

	function changed(next: boolean) {
		if (!next) query = '';
		pointing = false;
	}

	/**
	 * bits-ui scrolls the list to whichever row is highlighted by setting its `scrollTop`, the
	 * pointer's too, so that is let through for the keys alone and a row pointed at stays in place.
	 */
	function followsKeys(node: HTMLElement) {
		const own = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
		Object.defineProperty(node, 'scrollTop', {
			configurable: true,
			get: () => own?.get?.call(node),
			set: (top: number) => {
				if (!pointing) own?.set?.call(node, top);
			},
		});
	}

	const styles = stylex.create({
		mark: { color: 'var(--foreground-muted)' },
		still: {
			backgroundColor: {
				default: 'var(--background-base)',
				':hover': { default: null, [pointer.fine]: 'var(--background-base)' },
			},
		},
		stillWords: { color: 'var(--foreground-muted)' },
		panel: {
			maxHeight: 'min(20rem, var(--bits-floating-available-height))',
			minWidth: 'var(--bits-floating-anchor-width)',
			backgroundColor: 'var(--background-surface)',
			borderColor: 'var(--border-default)',
			fontSize: fontSize.body,
			color: 'var(--foreground-strong)',
		},
		heading: { fontSize: fontSize.caption, color: 'var(--foreground-muted)' },
		item: {
			backgroundColor: {
				default: 'transparent',
				':is([data-highlighted])': 'var(--interaction-default)',
			},
			outline: 'none',
		},
		clock: {
			color: 'var(--foreground-muted)',
			fontSize: fontSize.label,
			fontVariantNumeric: 'tabular-nums',
		},
		words: { color: 'var(--foreground-muted)', fontSize: fontSize.label },
	});
</script>

<Combobox.Root
	type="single"
	name="timezone"
	allowDeselect={false}
	{disabled}
	bind:value
	bind:open
	onOpenChange={changed}
	inputValue={open ? query : value}
	{items}
>
	<!-- A press on a field taken over would still set a caret, so it does nothing. -->
	<label
		bind:this={anchor}
		onmousedown={(event) => {
			if (disabled) event.preventDefault();
		}}
		{...framed(
			`flex h-10 w-full items-center gap-2 rounded-field px-3 ${disabled ? 'cursor-not-allowed' : 'cursor-text'}`,
			box.frame,
			focused && box.live,
			disabled && styles.still,
		)}
	>
		<Combobox.Input
			aria-label="Timezone"
			placeholder="Search timezones"
			autocomplete="off"
			spellcheck="false"
			onclick={() => {
				pointing = false;
				open = true;
			}}
			onkeydown={() => (pointing = false)}
			onfocus={() => (focused = true)}
			onblur={() => (focused = false)}
			oninput={(event) => (query = event.currentTarget.value)}
			{...framed(
				`w-full min-w-0 grow ${disabled ? 'pointer-events-none' : ''}`,
				box.input,
				disabled && styles.stillWords,
			)}
		/>
		{#if !open}
			<span {...framed('shrink-0', styles.clock)}>{zoneClock(value, now)}</span>
		{/if}
		<span aria-hidden="true" {...framed('flex shrink-0', styles.mark)}>
			<Icon icon={SelectorIcon} size={16} />
		</span>
	</label>
	<Combobox.Portal>
		<Combobox.Content
			customAnchor={anchor}
			sideOffset={6}
			collisionPadding={WINDOW_INSET}
			{...framed('z-40 flex flex-col overflow-hidden rounded-panel border py-1 pl-1', styles.panel)}
		>
			<!-- bits-ui hides its viewport's scrollbar by its attribute, so it is left off here. -->
			<Combobox.Viewport>
				{#snippet child({ props })}
					<!-- A row and the list share one corner, concentric with the panel past its padding. -->
					<div
						{...mergeProps(props, {
							style: '--outer-radius: var(--radius-panel); --inset: 0.3125rem',
						})}
						data-combobox-viewport={undefined}
						onpointermovecapture={() => (pointing = true)}
						{@attach followsKeys}
						{...framed(
							'min-h-0 overscroll-contain',
							scrolling.panel,
							scrolling.kept,
							scrolling.cut,
						)}
					>
						{#each groups as group (group.heading)}
							<Combobox.Group>
								{#if group.heading}
									<Combobox.GroupHeading {...framed('px-3 pt-2 pb-1', styles.heading)}>
										{group.heading}
									</Combobox.GroupHeading>
								{/if}
								{#each group.zones as zone (zone)}
									<Combobox.Item
										value={zone}
										label={zone}
										{...framed(
											'flex cursor-pointer items-center justify-between gap-3 rounded-nested-squircle py-2 pr-2 pl-3',
											styles.item,
										)}
									>
										<span class="min-w-0 truncate">{zone}</span>
										<span {...framed('shrink-0', styles.clock)}>{zoneClock(zone, now)}</span>
									</Combobox.Item>
								{/each}
							</Combobox.Group>
						{:else}
							<p {...framed('px-3 py-2', styles.words)}>
								Nothing matches. Timezones are named for a large city, such as Asia/Shanghai.
							</p>
						{/each}
					</div>
				{/snippet}
			</Combobox.Viewport>
		</Combobox.Content>
	</Combobox.Portal>
</Combobox.Root>
