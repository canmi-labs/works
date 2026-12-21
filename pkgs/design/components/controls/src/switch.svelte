<script lang="ts">
	/**
	 * A setting that is on or off, its words beside a track whose knob slides across, by bits-ui's
	 * switch, which holds the keys and what assistive technology is told. `labelHidden` tells the
	 * words to assistive technology alone, where a card names the one thing it holds. An `onchange`
	 * answering with an act holds the switch where it stood until the act is confirmed.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Label, Switch } from 'bits-ui';
	import { framed } from '../../../styles/src/framed.js';
	import { duration, fontSize } from '../../../scale/src/scale.stylex.js';
	import { Held, underWay } from './held.svelte.js';

	let {
		label,
		checked = $bindable(false),
		disabled = false,
		labelHidden = false,
		note,
		onchange,
	}: {
		label: string;
		checked?: boolean;
		disabled?: boolean;
		labelHidden?: boolean;
		/** Its rule, which a card's foot shows while it is focused. */
		note?: string;
		/**
		 * Told each turn, for a switch whose value lives in its owner's state; answering with an act,
		 * the switch turns once it comes to anything but false.
		 */
		onchange?: (checked: boolean) => void | boolean | Promise<void | boolean>;
	} = $props();

	const held = new Held();
	/** Turns at once for a plain handler, and after its act for one that answers with an act. */
	function turn(next: boolean) {
		if (held.holding) return;
		const answer = onchange?.(next);
		if (!underWay(answer)) {
			if (answer !== false) checked = next;
			return;
		}
		void held.hold(answer).then((done) => {
			if (done !== false) checked = next;
		});
	}

	const id = $props.id();

	const styles = stylex.create({
		row: {
			color: 'var(--foreground-strong)',
			fontSize: fontSize.body,
		},
		/** Taken over by another setting: the whole row faded, its knob still showing the value. */
		dim: { opacity: 'var(--opacity-dimmed)' },
		track: {
			backgroundColor: {
				default: 'var(--interaction-strong)',
				':is([data-state=checked])': 'var(--interaction-focus)',
			},
			cursor: { default: 'pointer', ':disabled': 'not-allowed' },
			transitionProperty: 'background-color',
			transitionDuration: duration.base,
		},
		knob: {
			backgroundColor: 'var(--foreground-on-status)',
			boxShadow: '0 1px 2px oklch(0 0 0 / var(--interaction-step-5))',
			transform: {
				default: 'translateX(0)',
				':is([data-state=checked] > *)': 'translateX(1rem)',
			},
			transitionProperty: 'transform',
			transitionDuration: duration.base,
		},
		hidden: {
			position: 'absolute',
			width: '1px',
			height: '1px',
			overflow: 'hidden',
			clipPath: 'inset(50%)',
			whiteSpace: 'nowrap',
		},
	});
</script>

<div {...framed('flex items-center justify-between gap-4', styles.row, disabled && styles.dim)}>
	<Label.Root for={id} {...stylex.attrs(labelHidden && styles.hidden)}>{label}</Label.Root>
	<Switch.Root
		{id}
		bind:checked={() => checked, turn}
		{disabled}
		aria-busy={held.holding || undefined}
		data-note={note}
		{...framed(
			'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5',
			styles.track,
		)}
	>
		<Switch.Thumb {...framed('block size-4 rounded-full', styles.knob)} />
	</Switch.Root>
</div>
