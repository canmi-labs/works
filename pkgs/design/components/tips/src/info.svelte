<script lang="ts">
	/**
	 * An info mark beside what it explains, saying `tip` on pointing and on focus through
	 * ./tooltip.svelte. Its words state a fact, never a question.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { pointer } from '../../../scale/src/scale.stylex.js';
	import InfoCircleIcon from '@tabler/icons-svelte-runes/icons/info-circle';
	import Icon from '../../icon/src/icon.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import Tooltip from './tooltip.svelte';

	let {
		tip,
		label,
	}: {
		/** The fact it says. */
		tip: string;
		/** What assistive technology is told it is about. */
		label: string;
	} = $props();

	const styles = stylex.create({
		info: {
			color: {
				default: 'var(--foreground-subtle)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-muted)' },
				':active': 'var(--foreground-muted)',
			},
			cursor: 'help',
		},
	});
</script>

<Tooltip {tip} aria-label={label} {...framed('flex shrink-0', styles.info)}>
	<Icon icon={InfoCircleIcon} size={16} />
</Tooltip>
