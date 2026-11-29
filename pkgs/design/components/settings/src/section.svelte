<script lang="ts">
	/**
	 * One part of a settings page that saves nothing, drawn as ./card.svelte is, by ./look.ts. A
	 * foldable one opens and closes by its title on the spring a card's foot rises on, its edge
	 * cutting what it holds and nothing inside moving, bits-ui's Collapsible holding what it tells.
	 * One `kept` stands as it was left from the first frame, by ../../../styles/src/early.ts.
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
	import { look } from './look.js';

	let {
		title,
		lead,
		foldable = false,
		open = $bindable(!foldable),
		kept,
		children,
	}: {
		title: string;
		/** What is said under the title, words or words holding a link. */
		lead?: string | Snippet;
		/** Whether its title opens and closes it, closed until pressed. */
		foldable?: boolean;
		open?: boolean;
		/** The key its fold is kept under in the `reader` record, so it opens as it was left. */
		kept?: string;
		children: Snippet;
	} = $props();

	const id = $props.id();

	/**
	 * Whether what it holds is laid out, kept through a close until the edge has cut it all. A kept
	 * one is drawn holding it, shown or not by `--kept` until it settles.
	 */
	let laid = $state(untrack(() => open || kept !== undefined));
	/** Whether it has read its fold back, CSS no longer standing in for it. */
	let read = $state(false);
	let box: HTMLElement | undefined = $state();
	let inner: HTMLElement | undefined = $state();
	let stop = () => {};
	/** Whether the fold has been read back yet, and whether the next change is that reading. */
	let settled = false;
	let quiet = false;

	/** Springs the box's height to what it holds, or to nothing, laying it out or away around it. */
	async function fold(to: boolean) {
		stop();
		if (!box || !inner) return;
		// Held at the height it stands at before anything is laid out, so an open grows from it.
		const from = box.getBoundingClientRect().height;
		box.style.height = `${from}px`;
		box.style.overflow = 'hidden';
		if (to) {
			laid = true;
			await tick();
		}
		// Closed, the box keeps the inset under what it held, the section's edge resting there.
		const end = to ? inner.offsetHeight : parseFloat(getComputedStyle(inner).paddingBottom);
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
				if (localKept(kept, false).current) {
					quiet = true;
					open = true;
				} else laid = false;
				read = true;
				return;
			}
			if (quiet) {
				quiet = false;
				return;
			}
			if (kept) localKept(kept, false).set(to);
			void fold(to);
		});
	});

	const styles = stylex.create({
		trigger: { color: 'var(--foreground-muted)' },
		turn: {
			transform: {
				default: 'var(--turned, rotate(0deg))',
				':is([data-state=open] *)': 'rotate(90deg)',
			},
			transitionProperty: 'transform',
			transitionDuration: duration.base,
		},
		// held, shown by the space toggle until the section settles, then by whether it is laid.
		held: {
			display: { default: 'var(--shown, none)' as 'none', ':is([data-settled] *)': 'flex' },
			flexDirection: 'column',
		},
	});
</script>

{#snippet said()}
	{#if lead}<p {...stylex.attrs(look.lead)}>
			{#if typeof lead === 'string'}{lead}{:else}{@render lead()}{/if}
		</p>{/if}
{/snippet}

<!-- A foldable one keeps its inset inside, so the box it springs is its edge, cutting there. -->
<section
	aria-labelledby={id}
	data-kept={kept}
	data-settled={kept === undefined || read ? '' : undefined}
	data-card
	{...framed(
		foldable ? 'flex flex-col rounded-card border' : 'flex flex-col p-6 rounded-card border',
		look.ground,
	)}
>
	{#if foldable}
		<Collapsible.Root bind:open class="flex flex-col">
			<header class="flex flex-col gap-1 px-6 pt-6">
				<!-- Its head is no button, inside which a browser selects nothing. -->
				<Collapsible.Trigger>
					{#snippet child({ props })}
						<div
							{...headProps(props)}
							{@attach selectable}
							{...framed(
								'flex w-full cursor-pointer items-center justify-between gap-3',
								styles.trigger,
							)}
						>
							<h2 {id} {...stylex.attrs(look.title)}>{title}</h2>
							<span style="--turned: var(--kept) rotate(90deg)" {...stylex.attrs(styles.turn)}>
								<Icon icon={ChevronRightIcon} size={18} />
							</span>
						</div>
					{/snippet}
				</Collapsible.Trigger>
				{@render said()}
			</header>
			<!-- The gap and the inset under it ride inside, so the box's end is the section's edge. -->
			<div bind:this={box}>
				<div bind:this={inner} class="px-6 pb-6">
					<Collapsible.Content forceMount>
						{#snippet child({ props })}
							{#if laid}<div
									{...props}
									style="--shown: var(--kept) flex"
									{...framed('gap-5 pt-5', styles.held)}
								>
									{@render children()}
								</div>{/if}
						{/snippet}
					</Collapsible.Content>
				</div>
			</div>
		</Collapsible.Root>
	{:else}
		<div class="flex flex-col gap-5">
			<header class="flex flex-col gap-1">
				<h2 {id} {...stylex.attrs(look.title)}>{title}</h2>
				{@render said()}
			</header>
			{@render children()}
		</div>
	{/if}
</section>
