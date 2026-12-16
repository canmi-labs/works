<script lang="ts">
	/**
	 * The ways out of an error page, as one sentence: a report, where the app can take one, and an
	 * address to write to. Each told from the muted sentence around it by its ink alone. The app
	 * gives both; see lib's spec/design/components.md, "An error page".
	 */
	import * as stylex from '@stylexjs/stylex';
	import { duration, pointer } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { WORDS } from './words.js';
	import { selectable } from '../../../styles/src/selecting.js';

	let {
		address,
		report,
		missing = false,
	}: {
		/** Where to write. */
		address: string;
		/** Opens the app's report form; none, and only the address is offered. */
		report?: () => unknown;
		/** A refusal or an absence, a status under 500 rather than a failure, so only the address. */
		missing?: boolean;
	} = $props();

	const styles = stylex.create({
		control: {
			color: {
				default: 'var(--foreground-default)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			transitionProperty: 'color',
			transitionDuration: duration.base,
		},
		button: { backgroundColor: 'transparent', font: 'inherit' },
	});
</script>

{#snippet written()}<a
		{@attach selectable}
		href="mailto:{address}"
		class={stylex.attrs(styles.control).class}
	>
		{address}
	</a>{/snippet}

{#if missing || !report}
	{WORDS.mistake} {@render written()}
{:else}
	{WORDS.report[0]}
	<button
		type="button"
		{...framed('cursor-pointer', styles.button, styles.control)}
		onclick={() => void report()}
	>
		{WORDS.report[1]}
	</button>
	{WORDS.report[2]}
	{@render written()}
{/if}
