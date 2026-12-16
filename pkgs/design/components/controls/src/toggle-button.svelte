<script lang="ts">
	/**
	 * A button that stays pressed or not, as a filter laid over others is, by bits-ui's toggle, which
	 * tells assistive technology whether it is pressed. Pressing raises the piece under it and colors
	 * its icon, and nothing else. Its name opens beside the icon while a pointer rests on it, on
	 * ./segmented.svelte's spring, and closes when the pointer leaves.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Toggle } from 'bits-ui';
	import { onMount } from 'svelte';
	import { fade, stretch } from '@canmi/kit/motion';
	import Icon from '../../icon/src/icon.svelte';
	import type { IconComponent } from '../../icon/src/optics.js';
	import { framed } from '../../../styles/src/framed.js';
	import { borderWidth, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { raised } from './raised.js';

	let {
		label,
		icon,
		accent = false,
		pressed,
		onchange,
	}: {
		label: string;
		icon: IconComponent;
		/** Draws the icon in the contract's warning yellow while pressed, gray while let go. */
		accent?: boolean;
		pressed: boolean;
		onchange: (pressed: boolean) => void;
	} = $props();

	let mask: HTMLElement | null = $state(null);
	let name: HTMLElement | null = $state(null);
	/** Whether the name stands open while nothing moves, closed as the server draws it. */
	let rest = $state(false);
	let shown = false;
	let stop = () => {};

	/** Opens the name or closes it along the spring. */
	function open(to: boolean) {
		if (!mask || !name || to === shown) return;
		stop();
		shown = to;
		fade(name, to);
		stop = stretch(mask, to ? name.scrollWidth : 0, () => (rest = to));
	}

	/** A touch has no hover to leave, so only a mouse or a pen opens the name. */
	const hovering = (event: PointerEvent, to: boolean) => {
		if (event.pointerType !== 'touch') open(to);
	};

	onMount(() => () => stop());

	const styles = stylex.create({
		place: {
			// The piece's rule kept when it is gone, so pressing moves nothing.
			borderWidth: borderWidth.hairline,
			borderStyle: 'solid',
			borderColor: 'transparent',
			backgroundColor: 'transparent',
			color: 'var(--foreground-strong)',
			fontSize: fontSize.label,
			fontWeight: fontWeight.medium,
		},
		hovered: {
			backgroundColor: {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-subtle)' },
				':active': 'var(--interaction-subtle)',
			},
		},
		icon: { color: 'var(--foreground-muted)' },
		on: { color: 'var(--foreground-strong)' },
		accent: { color: 'var(--status-warning)' },
		mask: {
			width: { default: 'auto', ':is([data-open=false])': 0 },
		},
		name: {
			opacity: { default: 1, ':is([data-open=false])': 0 },
		},
	});
</script>

<Toggle.Root
	{pressed}
	onPressedChange={onchange}
	aria-label={label}
	onpointerenter={(event: PointerEvent) => hovering(event, true)}
	onpointerleave={(event: PointerEvent) => hovering(event, false)}
	{...framed('inline-flex cursor-pointer rounded-control border p-0.5', raised.well)}
>
	<span
		{...framed(
			'inline-flex h-7 items-center rounded-chip px-2',
			styles.place,
			pressed ? raised.piece : styles.hovered,
		)}
	>
		<span
			{...framed('flex shrink-0', styles.icon, pressed && (accent ? styles.accent : styles.on))}
		>
			<Icon {icon} size={14} />
		</span>
		<span
			bind:this={mask}
			data-open={rest}
			aria-hidden="true"
			{...framed('block overflow-hidden', styles.mask)}
		>
			<span
				bind:this={name}
				data-open={rest}
				{...framed('block w-max ps-1.5 whitespace-nowrap', styles.name)}
			>
				{label}
			</span>
		</span>
	</span>
</Toggle.Root>
