<script lang="ts">
	/**
	 * The chevron a fold shows, down while shut and turned half a turn up once open, by the `open`
	 * its caller holds or else by the trigger it stands directly in. See lib's
	 * spec/design/components.md, "A fold turns its chevron down and up".
	 */
	import * as stylex from '@stylexjs/stylex';
	import ChevronDownIcon from '@tabler/icons-svelte-runes/icons/chevron-down';
	import Icon from './icon.svelte';
	import { duration } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';

	let {
		open,
		early,
		size = 16,
	}: {
		/**
		 * Whether its fold is open, where the caller holds it; left off, the trigger it stands
		 * directly in turns it by its `data-state`, and an outer fold standing open turns nothing.
		 */
		open?: boolean;
		/**
		 * How a kept fold was first drawn, open or shut, until it has read its fold back, the early
		 * script's flag turning it until then; left off where nothing is kept or once it is read.
		 */
		early?: boolean;
		/** The icon's side in pixels. */
		size?: number;
	} = $props();

	// Before it settles the early script's flag stands over the state the fold was drawn in.
	const kept = $derived(
		early === undefined
			? undefined
			: early
				? 'var(--shut-turn, rotate(180deg))'
				: 'var(--kept) rotate(180deg)',
	);

	const styles = stylex.create({
		turn: { transitionProperty: 'transform', transitionDuration: duration.base },
		// Muted in a head of words, where a button holding it would color it otherwise.
		trigger: {
			color: 'var(--foreground-muted)',
			transform: { default: 'none', ':is([data-state=open] > *)': 'rotate(180deg)' },
		},
		turned: { transform: 'rotate(180deg)' },
	});
</script>

<span
	style:transform={kept}
	{...framed(
		'flex shrink-0',
		styles.turn,
		open === undefined ? styles.trigger : open && styles.turned,
	)}
>
	<Icon icon={ChevronDownIcon} {size} />
</span>
