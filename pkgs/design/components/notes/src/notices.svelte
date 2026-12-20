<script lang="ts">
	/**
	 * The corner the notices stand in, at the window's lower right, the newest in front nearest the
	 * corner and the older ones behind it, each showing an edge over it. Pointing at them or focusing
	 * one opens them upward into a list and holds every one's time. Drawn once, by the root layout.
	 * spec/design/components.md, "A notice says what has no card to say it".
	 */
	import * as stylex from '@stylexjs/stylex';
	import AlertTriangleIcon from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import CircleCheckIcon from '@tabler/icons-svelte-runes/icons/circle-check';
	import CircleXIcon from '@tabler/icons-svelte-runes/icons/circle-x';
	import InfoCircleIcon from '@tabler/icons-svelte-runes/icons/info-circle';
	import XIcon from '@tabler/icons-svelte-runes/icons/x';
	import { fly } from 'svelte/transition';
	import Icon from '../../icon/src/icon.svelte';
	import IconButton from '../../icon/src/icon-button.svelte';
	import { spring, stilled } from '@canmi/kit/motion';
	import { fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { dismiss, hold, notices, release, type Tone } from './notify.svelte.js';

	const ICONS: Record<Tone, typeof InfoCircleIcon> = {
		critical: CircleXIcon,
		warning: AlertTriangleIcon,
		success: CircleCheckIcon,
		info: InfoCircleIcon,
	};

	/** A notice slides in from the right and out the same way, at once where less motion is asked. */
	const moving = () => ({ x: 24, duration: stilled() ? 0 : 200 });

	/** Pixels between two notices once open, and the edge an older one shows while folded. */
	const GAP = 8;
	const EDGE = 8;
	/** How much smaller each one further behind is drawn while folded. */
	const SHRINK = 0.05;
	/** The hairline over and under what a notice holds. */
	const RULES = 2;

	/** Where a notice is drawn, `y` up from the corner, and how much of its words show. */
	interface Box {
		y: number;
		scale: number;
		height: number;
		shown: number;
	}
	interface Card {
		node: HTMLElement;
		held: HTMLElement;
		box?: Box;
	}
	const cards = new Map<number, Card>();

	/** The newest first, as they are stacked and listed. */
	const stacked = $derived(notices.list.toReversed());
	let pointed = $state(false);
	let focused = $state(false);
	const open = $derived(pointed || focused);
	/** The room the open list takes, so the gaps between two keep it open. */
	let room = $state(0);

	function draw({ node, held }: Card, { y, scale, height, shown }: Box) {
		node.style.transform = `translateY(${-y}px) scale(${scale})`;
		node.style.height = `${height}px`;
		held.style.opacity = `${Math.min(1, Math.max(0, shown))}`;
	}

	let stop = () => {};
	/** Where each was last sent, so a change that moves nothing starts nothing. */
	let sent = '';

	/** Sends every notice to its place, folded or open, all by one spring from where they stand. */
	function arrange() {
		const standing = stacked.map(({ id }) => cards.get(id));
		// One not drawn yet arranges them all once it is measured.
		if (!standing.every((card) => card !== undefined)) return;
		const heights = standing.map(({ held }) => held.offsetHeight + RULES);
		let y = 0;
		const places = heights.map((height, depth): Box => {
			const top = y;
			y += height + GAP;
			return open
				? { y: top, scale: 1, height, shown: 1 }
				: {
						y: depth * EDGE,
						scale: 1 - depth * SHRINK,
						height: heights[0] ?? height,
						shown: depth === 0 ? 1 : 0,
					};
		});
		room = Math.max(0, y - GAP);
		const asked = JSON.stringify(stacked.map(({ id }, depth) => [id, places[depth]]));
		if (asked === sent) return;
		sent = asked;
		stop();
		const moves = standing.map((card, depth) => {
			const to = places[depth]!;
			// A new one comes in at its own place.
			return { card, from: card.box ?? to, to };
		});
		stop = spring((progress) => {
			const between = (from: number, to: number) => from + (to - from) * progress;
			for (const { card, from, to } of moves) {
				card.box = {
					y: between(from.y, to.y),
					scale: between(from.scale, to.scale),
					height: between(from.height, to.height),
					shown: between(from.shown, to.shown),
				};
				draw(card, card.box);
			}
		});
		// Its first frame now, so a new one is never painted before it has a place.
		for (const { card, from } of moves) if (!card.box) draw(card, (card.box = from));
	}

	/** Keeps `id`'s place from its first measure until it is gone. */
	const placed = (id: number) => (node: HTMLElement) => {
		const held = node.querySelector<HTMLElement>('[data-held]');
		if (!held) return;
		cards.set(id, { node, held });
		const observer = new ResizeObserver(() => arrange());
		observer.observe(held);
		return () => {
			observer.disconnect();
			cards.delete(id);
		};
	};

	$effect(() => {
		void stacked;
		void open;
		arrange();
	});
	// Every one's time stands while they are open, one raised meanwhile among them.
	$effect(() => {
		for (const { id } of notices.list) {
			if (open) hold(id);
			else release(id);
		}
		if (notices.list.length === 0) pointed = focused = false;
	});
	$effect(() => () => stop());

	let corner: HTMLElement | undefined = $state();
	/** Whether a key's focus stands in the corner, a pointer's press keeping nothing open. */
	const refocus = () => {
		const at = document.activeElement;
		focused = !!at && !!corner?.contains(at) && at.matches(':focus-visible');
	};

	const styles = stylex.create({
		notice: {
			backgroundColor: 'var(--background-surface)',
			borderColor: 'var(--border-default)',
			boxShadow: '0 4px 12px rgb(0 0 0 / 0.12), 0 1px 3px rgb(0 0 0 / 0.08)',
			color: 'var(--foreground-muted)',
			fontSize: fontSize.label,
			// A line as tall as the icon's row beside it, so the first lines stand level.
			lineHeight: '1.25rem',
		},
		words: { color: 'var(--foreground-strong)', fontWeight: fontWeight.medium },
		critical: { color: 'var(--status-critical)' },
		warning: { color: 'var(--status-warning)' },
		success: { color: 'var(--status-success)' },
		info: { color: 'var(--status-info)' },
		/** As far from the window's foot as from its side, across a narrow window. */
		corner: {
			bottom: 'calc(1rem + env(safe-area-inset-bottom))',
			right: '1rem',
			left: { default: '1rem', '@media (min-width: 48rem)': 'auto' },
		},
	});
</script>

<!-- Its own inset from the window's edge, the page left pressable around it. -->
<section
	bind:this={corner}
	aria-label="Notices"
	onpointerenter={() => (pointed = true)}
	onpointerleave={() => (pointed = false)}
	onfocusin={refocus}
	onfocusout={() => queueMicrotask(refocus)}
	style:height={open ? `${room}px` : undefined}
	{...framed(
		`${open ? 'pointer-events-auto' : 'pointer-events-none'} fixed z-50 md:w-96`,
		styles.corner,
	)}
>
	{#each stacked as notice (notice.id)}
		<!-- Its place by the spring, and within it the notice itself, which comes and goes. -->
		<div
			{@attach placed(notice.id)}
			style:z-index={notice.id}
			class="pointer-events-auto absolute inset-x-0 bottom-0 origin-top"
		>
			<div
				role={notice.tone === 'critical' ? 'alert' : 'status'}
				transition:fly={moving()}
				onoutroend={refocus}
				{...framed('h-full overflow-hidden rounded-panel border', styles.notice)}
			>
				<div data-held class="flex min-w-0 items-start gap-2.5 py-3 ps-3.5 pe-2.5">
					<span {...framed('flex h-5 shrink-0 items-center', styles[notice.tone])}>
						<Icon icon={ICONS[notice.tone]} size={16} />
					</span>
					<div class="flex min-w-0 grow flex-col gap-0.5">
						<p {...framed('wrap-break-word', styles.words)}>{notice.words}</p>
						{#if notice.detail}<p class="wrap-break-word">{notice.detail}</p>{/if}
					</div>
					<!-- Taller than a line by its press room, given back so it stands level with one. -->
					<span class="-my-0.5 flex shrink-0">
						<IconButton label="Close" size="xs" onclick={() => dismiss(notice.id)}>
							<Icon icon={XIcon} size={14} />
						</IconButton>
					</span>
				</div>
			</div>
		</div>
	{/each}
</section>
