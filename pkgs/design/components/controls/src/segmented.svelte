<script lang="ts" generics="Value extends string">
	/**
	 * One of a few side by side by bits-ui's toggle group, which holds the arrow keys and what
	 * assistive technology is told. Each shows its icon alone but the chosen one, whose name opens
	 * beside it while the raised piece travels there, on canmi.net's support spring. At rest the
	 * chosen option draws the piece itself, as the server does, so the page running changes nothing.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { ToggleGroup } from 'bits-ui';
	import { gsap } from 'gsap';
	import { onMount, untrack } from 'svelte';
	import { fade, spring, stretch } from '@canmi/kit/motion';
	import Icon from '../../icon/src/icon.svelte';
	import type { IconComponent } from '../../icon/src/optics.js';
	import { framed } from '../../../styles/src/framed.js';
	import { borderWidth, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { raised } from './raised.js';

	let {
		label,
		options,
		value,
		onchange,
	}: {
		/** What is being chosen, for assistive technology. */
		label: string;
		/** An option's `accent` draws its icon in the contract's warning yellow, as a star is. */
		options: readonly { value: Value; label: string; icon: IconComponent; accent?: boolean }[];
		value: Value;
		onchange: (value: Value) => void;
	} = $props();

	let frame: HTMLElement | null = $state(null);
	let ground: HTMLElement | null = $state(null);
	/** The option standing for `one`, found in the frame by its mark. */
	const itemOf = (one: Value) =>
		frame?.querySelector<HTMLElement>(`[data-option="${CSS.escape(one)}"]`) ?? null;
	// Bound by each option, so held as state, though only the slide reads them.
	const masks: Record<string, HTMLElement> = $state({});
	const names: Record<string, HTMLElement> = $state({});
	/** The choice that draws the piece and its open name while nothing moves. */
	let rest: Value = $state(untrack(() => value));
	/** The choice the names and the piece last went to. */
	let placed: Value = untrack(() => value);
	/** Whether the piece is on its way, drawn by the ground rather than an option. */
	let sliding = $state(false);
	let stop = () => {};

	/** Opens `to`'s name and closes the rest along the spring, the piece travelling with it. */
	function go(to: Value) {
		const target = itemOf(to);
		if (!ground || !target || to === placed) return;
		stop();
		const leaving = itemOf(placed);
		const from = sliding
			? {
					x: Number(gsap.getProperty(ground, 'x')),
					width: Number(gsap.getProperty(ground, 'width')),
				}
			: { x: leaving?.offsetLeft ?? target.offsetLeft, width: leaving?.offsetWidth ?? 0 };
		placed = to;
		const stops = options.flatMap(({ value: one }) => {
			const name = names[one];
			const mask = masks[one];
			if (name) fade(name, one === to);
			return mask ? [stretch(mask, one === to ? (name?.scrollWidth ?? 0) : 0)] : [];
		});
		gsap.set(ground, { x: from.x, width: from.width });
		sliding = true;
		const travel = spring(
			(progress) => {
				if (!ground) return;
				gsap.set(ground, {
					x: from.x + (target.offsetLeft - from.x) * progress,
					width: from.width + (target.offsetWidth - from.width) * progress,
				});
			},
			() => {
				// Handed back to the options, as the server draws them.
				rest = to;
				sliding = false;
			},
		);
		stop = () => {
			travel();
			for (const halt of stops) halt();
		};
	}

	onMount(() => () => stop());

	// A choice made elsewhere, as the address going back, moves there too.
	$effect(() => {
		const to = value;
		untrack(() => go(to));
	});

	const styles = stylex.create({
		option: {
			// The piece's rule kept where it is not drawn, so it moves nothing.
			borderWidth: borderWidth.hairline,
			borderStyle: 'solid',
			borderColor: 'transparent',
			backgroundColor: {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-subtle)' },
				':active': 'var(--interaction-subtle)',
			},
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
				':is([data-state=on])': 'var(--foreground-strong)',
			},
			fontSize: fontSize.label,
			fontWeight: fontWeight.medium,
		},
		/** The piece under an option while it travels, unseen at rest. */
		ground: {
			visibility: { default: 'hidden', ':is([data-sliding=true])': 'visible' },
		},
		accent: { color: 'var(--status-warning)' },
		/** The room a name opens in, none but the chosen one's at rest. */
		mask: {
			width: { default: 'auto', ':is([data-open=false])': 0 },
		},
		name: {
			opacity: { default: 1, ':is([data-open=false])': 0 },
		},
	});
</script>

<ToggleGroup.Root
	type="single"
	aria-label={label}
	{value}
	onValueChange={(next) => {
		if (!next) return;
		onchange(next as Value);
		go(next as Value);
	}}
	bind:ref={frame}
	{...framed('relative inline-flex gap-0.5 rounded-control border p-0.5', raised.well)}
>
	<span
		bind:this={ground}
		data-sliding={sliding}
		aria-hidden="true"
		{...framed('absolute top-0.5 bottom-0.5 left-0 w-0 rounded-chip', raised.piece, styles.ground)}
	></span>
	{#each options as option (option.value)}
		<ToggleGroup.Item
			value={option.value}
			aria-label={option.label}
			data-option={option.value}
			{...framed(
				'relative z-1 inline-flex h-7 cursor-pointer items-center rounded-chip px-2',
				styles.option,
				!sliding && option.value === rest && raised.piece,
			)}
		>
			<span {...framed('flex shrink-0', option.accent && styles.accent)}>
				<Icon icon={option.icon} size={14} />
			</span>
			<span
				bind:this={masks[option.value]}
				data-open={option.value === rest}
				aria-hidden="true"
				{...framed('block overflow-hidden', styles.mask)}
			>
				<span
					bind:this={names[option.value]}
					data-open={option.value === rest}
					{...framed('block w-max ps-1.5 whitespace-nowrap', styles.name)}
				>
					{option.label}
				</span>
			</span>
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
