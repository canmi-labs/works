<script lang="ts">
	/** A thing's further actions behind a button of three dots, its menu by bits-ui. */
	import * as stylex from '@stylexjs/stylex';
	import { pointer } from '../../../scale/src/scale.stylex.js';
	import DotsIcon from '@tabler/icons-svelte-runes/icons/dots';
	import { DropdownMenu } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import Icon from '../../icon/src/icon.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import MenuContent from './menu-content.svelte';

	let {
		label,
		children,
	}: {
		/** Whose actions they are, for assistive technology. */
		label: string;
		children: Snippet;
	} = $props();

	const styles = stylex.create({
		trigger: {
			backgroundColor: {
				default: 'transparent',
				':hover': { default: null, [pointer.fine]: 'var(--interaction-default)' },
				':active': 'var(--interaction-default)',
				':is([data-state=open])': 'var(--interaction-default)',
			},
			color: {
				default: 'var(--foreground-muted)',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
		},
	});
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label={label}
		{...framed(
			'relative z-1 inline-flex size-7 cursor-pointer items-center justify-center rounded-icon',
			styles.trigger,
		)}
	>
		<Icon icon={DotsIcon} size={18} />
	</DropdownMenu.Trigger>
	<!-- Opens rightward from the button, pushed back only as far as the window's edge asks. -->
	<MenuContent {label}>
		{@render children()}
	</MenuContent>
</DropdownMenu.Root>
