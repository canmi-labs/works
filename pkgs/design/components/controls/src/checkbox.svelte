<script lang="ts">
	/**
	 * A choice ticked or not, a small box beside its words, by bits-ui's checkbox, which holds the
	 * keys and what assistive technology is told. Ticked it fills in the focus blue, or in the status
	 * color `tone` names, a `color` of the app's own only where no token fits.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Checkbox, Label } from 'bits-ui';
	import CheckIcon from '@tabler/icons-svelte-runes/icons/check';
	import { duration, fontSize, radius } from '../../../scale/src/scale.stylex.js';

	let {
		label,
		checked = $bindable(false),
		disabled = false,
		tone,
		color,
		box = 'before',
		onchange,
	}: {
		label: string;
		checked?: boolean;
		disabled?: boolean;
		/** The status color it fills in when ticked, in place of the focus blue. */
		tone?: 'success' | 'info' | 'warning' | 'critical';
		/** A color of the app's own, any CSS color, which a tone given beside it yields to. */
		color?: string;
		/** Which side of its words the box stands. */
		box?: 'before' | 'after';
		/** Told each turn, for a choice whose value lives in its owner's state. */
		onchange?: (checked: boolean) => void;
	} = $props();

	const id = $props.id();

	/** The fill a tick lays, and the ink of the tick over it, black on yellow as a warning's. */
	const fill = $derived(color ?? (tone ? `var(--status-${tone})` : 'var(--interaction-focus)'));
	const ink = $derived(
		!color && tone === 'warning' ? 'var(--foreground-on-warning)' : 'var(--foreground-on-status)',
	);

	const styles = stylex.create({
		row: {
			display: 'inline-flex',
			alignItems: 'center',
			gap: '0.5rem',
			fontSize: fontSize.body,
			color: 'var(--foreground-strong)',
		},
		/** Taken over by another setting, the whole row faded, its box still showing the value. */
		dim: { opacity: 'var(--opacity-dimmed)' },
		after: { flexDirection: 'row-reverse' },
		box: {
			display: 'inline-flex',
			alignItems: 'center',
			justifyContent: 'center',
			width: '1rem',
			height: '1rem',
			flexShrink: 0,
			padding: 0,
			borderWidth: '1px',
			borderStyle: 'solid',
			borderRadius: radius.chip,
			cursor: { default: 'pointer', ':disabled': 'not-allowed' },
			borderColor: {
				default: 'var(--border-strong)',
				':is([data-state=checked])': 'var(--checkbox-fill)',
			},
			backgroundColor: {
				default: 'var(--background-surface)',
				':is([data-state=checked])': 'var(--checkbox-fill)',
			},
			color: 'var(--checkbox-ink)',
			transitionProperty: 'background-color, border-color',
			transitionDuration: duration.base,
		},
	});
</script>

<div {...stylex.attrs(styles.row, box === 'after' && styles.after, disabled && styles.dim)}>
	<Checkbox.Root
		{id}
		bind:checked
		onCheckedChange={onchange}
		{disabled}
		style="--checkbox-fill: {fill}; --checkbox-ink: {ink}"
		{...stylex.attrs(styles.box)}
	>
		{#snippet children({ checked: ticked })}
			{#if ticked}<CheckIcon size={12} stroke={3} />{/if}
		{/snippet}
	</Checkbox.Root>
	<Label.Root for={id}>{label}</Label.Root>
</div>
