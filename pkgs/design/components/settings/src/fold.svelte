<script lang="ts">
	/**
	 * A level inside a card that opens and closes by its head, as ./section.svelte folds a section,
	 * on the same spring and with the same `kept` reading, drawn as a row on the card's own ground.
	 */
	import * as stylex from '@stylexjs/stylex';
	import ChevronRightIcon from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { Collapsible } from 'bits-ui';
	import { tick, untrack, type Snippet } from 'svelte';
	import Icon from '../../icon/src/icon.svelte';
	import { spring } from '@canmi/kit/motion';
	import { duration } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { headProps, selectable } from '../../../styles/src/selecting.js';
	import { localKept } from '@canmi/kit/state/kept';

	let {
		open = $bindable(false),
		kept,
		label,
		trailing = false,
		head,
		end,
		children,
	}: {
		open?: boolean;
		/**
		 * The key its fold is kept under in the `reader` record, as `open` stands until moved; left
		 * off, the fold is kept nowhere and opens as `open` says on every load and every redraw.
		 */
		kept?: string;
		/** What assistive technology is told the head opens. */
		label: string;
		/** Its chevron after its head's words, so the words stand in line with what is above. */
		trailing?: boolean;
		/** What stands in its head beside the chevron. */
		head: Snippet;
		/** What stands at its head's end outside the toggle, as a menu, which opens nothing. */
		end?: Snippet;
		children: Snippet;
	} = $props();

	/** How a kept fold stands until it is moved, open or closed as it was first drawn. */
	const first = untrack(() => open);
	/** Whether what it holds is laid out; a kept one is drawn holding it until it settles. */
	let laid = $state(untrack(() => open || kept !== undefined));
	let read = $state(false);
	let box: HTMLElement | undefined = $state();
	let inner: HTMLElement | undefined = $state();
	let stop = () => {};
	let settled = false;
	let quiet = false;

	/** Springs the box's height to what it holds, or to nothing, laying it out or away around it. */
	async function fold(to: boolean) {
		stop();
		if (!box || !inner) return;
		const from = box.getBoundingClientRect().height;
		box.style.height = `${from}px`;
		box.style.overflow = 'hidden';
		if (to) {
			laid = true;
			await tick();
		}
		const end = to ? inner.offsetHeight : 0;
		stop = spring(
			(progress) => {
				if (box) box.style.height = `${Math.max(0, from + (end - from) * progress)}px`;
			},
			() => {
				if (!to) laid = false;
				if (box) {
					box.style.height = '';
					box.style.overflow = '';
				}
			},
		);
	}

	$effect(() => {
		const to = open;
		untrack(() => {
			// The first frame already stands as it was left, so reading it back moves nothing.
			if (!settled) {
				settled = true;
				if (kept === undefined) return;
				const was = localKept(kept, first).current;
				if (was !== open) {
					quiet = true;
					open = was;
				}
				if (!was) laid = false;
				read = true;
				return;
			}
			if (quiet) {
				quiet = false;
				return;
			}
			if (kept) localKept(kept, first).set(to);
			void fold(to);
		});
	});

	// What it holds starts where its head's words do, past the 16px chevron and its 4px gap.
	const styles = stylex.create({
		chevron: { color: 'var(--foreground-muted)' },
		turn: {
			transform: {
				default: 'var(--turned, rotate(0deg))',
				// Its own trigger's state alone, as an outer fold stands open around it.
				':is([data-state=open] > *)': 'rotate(90deg)',
			},
			transitionProperty: 'transform',
			transitionDuration: duration.base,
		},
		held: {
			display: { default: 'var(--shown, none)' as 'none', ':is([data-settled] *)': 'flex' },
		},
	});
</script>

<div
	data-kept={kept}
	data-settled={kept !== undefined && read ? '' : undefined}
	class="flex flex-col"
>
	<Collapsible.Root bind:open class="flex flex-col">
		<div class="flex min-w-0 items-center gap-3">
			<!-- Its head is no button, inside which a browser selects nothing. -->
			<Collapsible.Trigger aria-label={label}>
				{#snippet child({ props })}
					<div
						{...headProps(props)}
						{@attach selectable}
						class="flex w-full min-w-0 cursor-pointer items-center gap-1 text-start"
					>
						{#snippet chevron()}
							<span
								style:--turned={kept === undefined || read
									? undefined
									: first
										? 'var(--shut-turn, rotate(90deg))'
										: 'var(--kept) rotate(90deg)'}
								{...framed('flex shrink-0', styles.chevron, styles.turn)}
							>
								<Icon icon={ChevronRightIcon} size={16} />
							</span>
						{/snippet}
						{#if !trailing}{@render chevron()}{/if}
						<span class={['flex min-w-0 items-center gap-3', !trailing && 'grow']}
							>{@render head()}</span
						>
						{#if trailing}{@render chevron()}<span class="grow"></span>{/if}
					</div>
				{/snippet}
			</Collapsible.Trigger>
			{@render end?.()}
		</div>
		<div bind:this={box}>
			<div bind:this={inner}>
				<Collapsible.Content forceMount>
					{#snippet child({ props })}
						{#if laid}<div
								{...props}
								style:--shown={kept === undefined
									? 'flex'
									: first
										? 'var(--shut, flex)'
										: 'var(--kept) flex'}
								{...framed(
									trailing ? 'flex-col gap-3 pt-2' : 'flex-col gap-3 ps-5 pt-2',
									styles.held,
								)}
							>
								{@render children()}
							</div>{/if}
					{/snippet}
				</Collapsible.Content>
			</div>
		</div>
	</Collapsible.Root>
</div>
