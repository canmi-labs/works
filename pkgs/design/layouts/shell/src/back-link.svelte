<script lang="ts">
	/**
	 * The way up to what holds a list of pages, a step smaller and fainter than a page's own link so
	 * it reads as the level above rather than one more page. It shares ./nav-link.svelte's columns,
	 * its chevron centered in their icons' and its words starting where theirs do. Folded, an arrow
	 * turning back stands in the chevron's place, as large as their icons and over the same square
	 * wash, its name a tooltip.
	 */
	import * as stylex from '@stylexjs/stylex';
	import ArrowBackIcon from '@tabler/icons-svelte-runes/icons/arrow-back';
	import ChevronLeftIcon from '@tabler/icons-svelte-runes/icons/chevron-left';
	import Icon from '../../../components/icon/src/icon.svelte';
	import Tooltip from '../../../components/tips/src/tooltip.svelte';
	import { duration, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { selectable } from '../../../styles/src/selecting.js';
	import { folding, readRail } from './folding.js';

	let { href, label }: { href: string; label: string } = $props();

	/** Whether the sidebar around is its icons alone, where the name is told by a tooltip. */
	const rail = readRail();

	const styles = stylex.create({
		link: {
			'--wash': {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-subtle)' },
				':active': 'var(--interaction-subtle)',
			},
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
		/** The pointer's tint while folded, 3px past the row above and below, so as tall as wide. */
		wash: {
			backgroundColor: 'var(--wash)',
			transitionProperty: 'background-color',
			transitionDuration: duration.base,
		},
	});
</script>

<Tooltip tip={label} side="right" instant disabled={!rail()}>
	{#snippet held(props)}
		<a
			{...props}
			{href}
			{@attach selectable}
			{...framed(
				'relative isolate flex h-7 items-center gap-2.5 mb-2 px-3 rounded-control',
				styles.link,
			)}
		>
			<span
				aria-hidden="true"
				{...framed(
					'absolute -z-1 -inset-y-0.75 inset-x-0 rounded-control',
					styles.wash,
					folding.instead,
				)}
			></span>
			<span {...framed('relative flex w-4.5 shrink-0 justify-center', folding.icon)}>
				<span {...framed('flex', folding.words)}><Icon icon={ChevronLeftIcon} size={14} /></span>
				<span {...framed('absolute inset-0 flex items-center justify-center', folding.instead)}>
					<Icon icon={ArrowBackIcon} size={18} stroke={1.75} />
				</span>
			</span>
			<span {...framed('min-w-0 grow truncate', folding.words)}>{label}</span>
		</a>
	{/snippet}
</Tooltip>
