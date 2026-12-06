<script lang="ts">
	/**
	 * The way back to the list a page stands under, on the top bar's left, as ./back-link.svelte is
	 * the way up in the sidebar.
	 */
	import * as stylex from '@stylexjs/stylex';
	import ChevronLeftIcon from '@tabler/icons-svelte-runes/icons/chevron-left';
	import Icon from '../../../components/icon/src/icon.svelte';
	import { duration, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { selectable } from '../../../styles/src/selecting.js';

	let { href, label }: { href: string; label: string } = $props();

	const styles = stylex.create({
		link: {
			color: {
				default: 'var(--foreground-subtle)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
			transitionProperty: 'color',
			transitionDuration: duration.base,
		},
	});
</script>

<a {href} {@attach selectable} {...framed('flex items-center gap-1.5', styles.link)}>
	<Icon icon={ChevronLeftIcon} size={16} />
	{label}
</a>
