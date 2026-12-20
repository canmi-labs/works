<script lang="ts">
	/**
	 * One page in a list of pages: its icon and name, the pointer's tint over it, and the
	 * selection's when it is the page being read or a page under it. Its `current` is what
	 * assistive technology is told: `page` where it is the page, `true` where the page is somewhere
	 * under it. See lib's spec/design/components.md, "A link to a page".
	 */
	import * as stylex from '@stylexjs/stylex';
	import { mergeProps } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import {
		duration,
		fontSize,
		fontWeight,
		pointer,
		ring,
	} from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { selectable } from '../../../styles/src/selecting.js';
	import ChevronRightIcon from '@tabler/icons-svelte-runes/icons/chevron-right';
	import Icon from '../../../components/icon/src/icon.svelte';
	import type { IconComponent } from '../../../components/icon/src/optics.js';
	import Tooltip from '../../../components/tips/src/tooltip.svelte';
	import { folding, readRail } from './folding.js';

	let {
		href,
		label,
		icon,
		mark,
		current = false,
		deeper = false,
		count,
		lifted = false,
		...rest
	}: {
		href: string;
		label: string;
		icon?: IconComponent;
		/** A mark of the app's own in the icon's place, 18px, as a vendor's on a driver's page. */
		mark?: Snippet;
		current?: 'page' | 'true' | false;
		/** Leading to a list a level below, marked by a chevron at its end. */
		deeper?: boolean;
		/** How many its page holds, said quietly at its end. */
		count?: number;
		/** Its list draws its selection, ./nav-selection.svelte, its own wash the pointer's alone. */
		lifted?: boolean;
	} & Omit<HTMLAnchorAttributes, 'href' | 'class'> = $props();

	/** Whether the sidebar around is its icons alone, where the page's name is told by a tooltip. */
	const rail = readRail();

	const styles = stylex.create({
		/**
		 * Rows touch, so the pointer meets no gap between them, and each draws its wash 2px in from
		 * its top and bottom, so two lit side by side stand 4px apart with the list as dense as before.
		 */
		link: {
			'--wash': {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-subtle)' },
				':active': 'var(--interaction-subtle)',
			},
			// A vendor's colored mark stands in gray as the words do muted, in color once pointed at,
			// each mark gained to one gray by the app's mark reading `--mark-gray`.
			'--muted': { default: '1', ':hover': { default: null, [pointer.fine]: '0' }, ':active': '0' },
			'--mark-gray': { default: '0.45', ':is([data-theme=dark] *)': '0.6' },
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
			transitionProperty: 'color',
			transitionDuration: duration.base,
			// The ring goes on the wash, the shape the pointer sees, and not on the row.
			outline: 'none',
		},
		/** The wash, and its ring under keyboard focus, gone after a press as the row's would be. */
		wash: {
			backgroundColor: 'var(--wash)',
			outline: {
				default: 'none',
				':is(:focus-visible > *)': `var(--focus-ring-suppress, ${ring.bold} solid var(--interaction-focus))`,
			},
			transitionProperty: 'background-color',
			transitionDuration: duration.base,
		},
		/**
		 * The selected row's wash handed to the list's selection at once, with no fade, as both
		 * standing together for the fade would read brighter for a moment.
		 */
		handed: { transitionDuration: { default: duration.base, ':is([data-glides] *)': '0s' } },
		/** A vendor's mark, gray until its row is pointed at or open. */
		mark: {
			filter: 'grayscale(var(--muted))',
			transitionProperty: 'filter',
			transitionDuration: duration.base,
		},
		/** The chevron of a way a level below, as quiet as the way back up. */
		deeper: { color: 'var(--foreground-subtle)' },
		count: { color: 'var(--foreground-subtle)', fontSize: fontSize.caption },
		current: {
			'--wash': 'var(--interaction-muted)',
			'--muted': '0',
			color: 'var(--foreground-strong)',
		},
		/**
		 * The selection drawn by the list beneath once it stands, `data-glides` on the list, so the row
		 * adds no wash of its own over it, and draws its own before then, as on the first paint.
		 */
		lifted: {
			'--wash': {
				default: 'var(--interaction-muted)',
				':is([data-glides] *)': 'transparent',
			},
			'--muted': '0',
			color: 'var(--foreground-strong)',
		},
	});
</script>

<Tooltip tip={label} side="right" instant disabled={!rail()}>
	{#snippet held(props)}
		<a
			{...mergeProps(props, rest)}
			{href}
			aria-current={current || undefined}
			{@attach selectable}
			{...framed(
				'relative isolate flex h-9.5 items-center gap-2.5 px-3',
				styles.link,
				current !== false && (lifted ? styles.lifted : styles.current),
			)}
		>
			<span
				aria-hidden="true"
				{...framed(
					'absolute -z-1 inset-y-0.5 inset-x-0 rounded-control',
					styles.wash,
					current !== false && lifted && styles.handed,
				)}
			></span>
			<span {...framed('flex shrink-0', folding.icon)}>
				{#if mark}
					<span {...framed('flex', styles.mark)}>{@render mark()}</span>
				{:else if icon}
					<Icon {icon} size={18} stroke={1.75} />
				{/if}
			</span>
			<span {...framed('min-w-0 grow truncate', folding.words)}>{label}</span>
			{#if count !== undefined}
				<span {...framed('shrink-0 tabular-nums', styles.count, folding.words)}>{count}</span>
			{/if}
			{#if deeper}<span
					aria-hidden="true"
					{...framed('flex shrink-0', styles.deeper, folding.words)}
				>
					<Icon icon={ChevronRightIcon} size={14} />
				</span>{/if}
		</a>
	{/snippet}
</Tooltip>
