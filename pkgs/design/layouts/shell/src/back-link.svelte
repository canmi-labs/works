<script lang="ts">
	/**
	 * The way up to what holds a list of pages, a step smaller and fainter than a page's own link so
	 * it reads as the level above rather than one more page. It shares ./nav-link.svelte's columns,
	 * its chevron centered in their icons' and its words starting where theirs do.
	 */
	import * as stylex from '@stylexjs/stylex';
	import ChevronLeftIcon from '@tabler/icons-svelte-runes/icons/chevron-left';
	import Icon from '../../../components/icon/src/icon.svelte';
	import { duration, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { selectable } from '../../../styles/src/selecting.js';
	import { folding } from './folding.js';

	let { href, label }: { href: string; label: string } = $props();

	const styles = stylex.create({
		link: {
			color: {
				default: 'var(--foreground-subtle)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			fontSize: fontSize.label,
			fontWeight: fontWeight.medium,
			transitionProperty: 'color',
			transitionDuration: duration.base,
		},
	});
</script>

<a
	{href}
	{@attach selectable}
	{...framed('flex h-7 items-center gap-2.5 mb-2 px-3 rounded-control', styles.link)}
>
	<span {...framed('flex w-4.5 shrink-0 justify-center', folding.icon)}>
		<Icon icon={ChevronLeftIcon} size={14} />
	</span>
	<span {...framed('min-w-0 grow truncate', folding.words)}>{label}</span>
</a>
