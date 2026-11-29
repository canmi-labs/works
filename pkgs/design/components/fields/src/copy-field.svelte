<script lang="ts">
	/**
	 * A value shown to be copied rather than changed, as an id or an address is, its label above
	 * and a button at its end that copies `copy`, the value unless given, its icon a check a moment.
	 */
	import * as stylex from '@stylexjs/stylex';
	import CheckIcon from '@tabler/icons-svelte-runes/icons/check';
	import CopyIcon from '@tabler/icons-svelte-runes/icons/copy';
	import { Button } from 'bits-ui';
	import Icon from '../../icon/src/icon.svelte';
	import { borderWidth, fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { quiet } from '../../settings/src/look.js';
	import { copier } from '@canmi/kit/behavior/copier';

	let {
		label,
		value,
		copy = value,
		labelHidden = false,
	}: {
		label: string;
		value: string;
		copy?: string;
		/** Told to assistive technology alone, where its card names the one thing it holds. */
		labelHidden?: boolean;
	} = $props();

	const id = $props.id();
	const copying = copier();
	const write = () => copying.write(copy);

	const styles = stylex.create({
		label: {
			color: 'var(--foreground-strong)',
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
		},
		box: {
			paddingInlineStart: '0.75rem',
			// The button as far from the end as from the top and the bottom.
			paddingInlineEnd: `calc((2.5rem - 1.75rem) / 2 - ${borderWidth.hairline})`,
			borderColor: 'var(--border-default)',
			backgroundColor: 'var(--background-base)',
		},
		value: {
			color: 'var(--foreground-strong)',
			fontFamily: 'var(--font-mono)',
			fontSize: fontSize.body,
		},
	});
</script>

<div class="flex flex-col gap-2">
	<span id="{id}-label" class={labelHidden ? 'sr-only' : stylex.attrs(styles.label).class}>
		{label}
	</span>
	<div {...framed('flex h-10 items-center gap-2 rounded-field border', styles.box)}>
		<span aria-labelledby="{id}-label" {...framed('min-w-0 grow truncate', styles.value)}
			>{value}</span
		>
		<Button.Root
			type="button"
			aria-label={copying.done ? `${label} copied` : `Copy ${label.toLowerCase()}`}
			onclick={write}
			{...framed(
				'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-icon',
				quiet.button,
			)}
		>
			<Icon icon={copying.done ? CheckIcon : CopyIcon} size={16} />
		</Button.Root>
	</div>
	<span aria-live="polite" class="sr-only">{copying.done ? `${label} copied.` : ''}</span>
</div>
