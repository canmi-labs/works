<script lang="ts">
	/**
	 * The corner the notices stand in, under the top bar at the window's right, newest last, each a
	 * line in its tone with a way to close it, held while pointed at or focused. Drawn once, by the
	 * root layout. spec/design/components.md, "A notice says what has no card to say it".
	 */
	import * as stylex from '@stylexjs/stylex';
	import AlertTriangleIcon from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import CircleCheckIcon from '@tabler/icons-svelte-runes/icons/circle-check';
	import CircleXIcon from '@tabler/icons-svelte-runes/icons/circle-x';
	import InfoCircleIcon from '@tabler/icons-svelte-runes/icons/info-circle';
	import XIcon from '@tabler/icons-svelte-runes/icons/x';
	import { fly } from 'svelte/transition';
	import Icon from '../../icon/src/icon.svelte';
	import IconButton from '../../icon/src/icon-button.svelte';
	import { stilled } from '@canmi/kit/motion';
	import { fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { dismiss, hold, notices, release, type Tone } from './notify.svelte.js';

	const ICONS: Record<Tone, typeof InfoCircleIcon> = {
		critical: CircleXIcon,
		warning: AlertTriangleIcon,
		success: CircleCheckIcon,
		info: InfoCircleIcon,
	};

	/** A notice slides in from the right and out the same way, at once where less motion is asked. */
	const moving = () => ({ x: 24, duration: stilled() ? 0 : 200 });

	const styles = stylex.create({
		notice: {
			backgroundColor: 'var(--background-surface)',
			borderColor: 'var(--border-default)',
			boxShadow: '0 4px 12px rgb(0 0 0 / 0.12), 0 1px 3px rgb(0 0 0 / 0.08)',
			color: 'var(--foreground-strong)',
			fontSize: fontSize.label,
			// A line as tall as the icon's row beside it, so the first lines stand level.
			lineHeight: '1.25rem',
		},
		critical: { color: 'var(--status-critical)' },
		warning: { color: 'var(--status-warning)' },
		success: { color: 'var(--status-success)' },
		info: { color: 'var(--status-info)' },
		/** Under the top bar at its taller, a notice's gap clear of it, across a narrow window. */
		corner: {
			top: 'calc(4.5rem + env(safe-area-inset-top))',
			right: '1rem',
			left: { default: '1rem', '@media (min-width: 48rem)': 'auto' },
		},
	});
</script>

<!-- Its own inset from the window's edge, the page left pressable around it. -->
<section
	aria-label="Notices"
	{...framed('pointer-events-none fixed z-50 flex flex-col items-end gap-2 md:w-96', styles.corner)}
>
	{#each notices.list as notice (notice.id)}
		<div
			role={notice.tone === 'critical' ? 'alert' : 'status'}
			onpointerenter={() => hold(notice.id)}
			onpointerleave={() => release(notice.id)}
			onfocusin={() => hold(notice.id)}
			onfocusout={() => release(notice.id)}
			transition:fly={moving()}
			{...framed(
				'pointer-events-auto flex w-full min-w-0 items-start gap-2.5 rounded-control border py-2.5 ps-3 pe-1.5',
				styles.notice,
			)}
		>
			<span {...framed('flex h-5 shrink-0 items-center', styles[notice.tone])}
				><Icon icon={ICONS[notice.tone]} size={16} /></span
			>
			<p class="min-w-0 grow">{notice.words}</p>
			<IconButton label="Close" size="xs" onclick={() => dismiss(notice.id)}>
				<Icon icon={XIcon} size={14} />
			</IconButton>
		</div>
	{/each}
</section>
