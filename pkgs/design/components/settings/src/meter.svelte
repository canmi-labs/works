<script lang="ts">
	/**
	 * How much of something is left, as a thin bar: the part left in the accent, the part spent on
	 * the track a switch stands on, told to assistive technology as a meter.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { duration } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		value,
		label,
		said,
		tone,
	}: {
		/** How much is left, from 0 to 1, held to that range. */
		value: number;
		/** What the meter measures, as assistive technology is told it. */
		label: string;
		/** The value in words, as `9 days left`. */
		said?: string;
		/**
		 * The left part's ink where it says more than how much: an end near or past warns, a long way
		 * off reassures, and the accent stands otherwise.
		 */
		tone?: 'success' | 'warning' | 'critical';
	} = $props();

	const left = $derived(Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)));

	const styles = stylex.create({
		track: { backgroundColor: 'var(--interaction-strong)' },
		fill: {
			backgroundColor: 'var(--interaction-focus)',
			transitionProperty: 'width',
			transitionDuration: duration.base,
		},
		success: { backgroundColor: 'var(--status-success)' },
		warning: { backgroundColor: 'var(--status-warning)' },
		critical: { backgroundColor: 'var(--status-critical)' },
	});
</script>

<span
	role="meter"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(left * 100)}
	aria-valuetext={said}
	{...framed('flex h-1.5 w-full overflow-hidden rounded-full', styles.track)}
>
	<span
		style:width="{left * 100}%"
		{...framed('block h-full rounded-full', styles.fill, tone && styles[tone])}
	></span>
</span>
