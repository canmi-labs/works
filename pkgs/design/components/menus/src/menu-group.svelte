<script lang="ts">
	/**
	 * A group of a menu's rows under a head, which assistive technology names the group by, parted
	 * from the rows above it by a rule where it is not the first. bits-ui holds the group.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { DropdownMenu } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { borderWidth, fontSize } from '../../../scale/src/scale.stylex.js';

	let {
		parted = false,
		dense = false,
		heading,
		children,
	}: {
		parted?: boolean;
		/** Its rows closer, as a menu's few standing choices under a list. */
		dense?: boolean;
		heading: Snippet;
		children: Snippet;
	} = $props();

	const styles = stylex.create({
		parted: {
			borderTopWidth: borderWidth.hairline,
			borderTopStyle: 'solid',
			borderTopColor: 'var(--border-subtle)',
		},
		dense: { '--menu-row': 'calc(1rem + (2.25rem - 1rem) / 2)' },
		heading: {
			color: 'var(--foreground-subtle)',
			fontSize: fontSize.caption,
		},
	});
</script>

<!-- A rule stands as far from the row above as the menu's edge, so no wash touches it. -->
<DropdownMenu.Group
	{...framed(parted ? 'mt-1' : '', parted && styles.parted, dense && styles.dense)}
>
	<DropdownMenu.GroupHeading
		{...framed('flex flex-col gap-0.5 px-1.5 pt-1 -mb-0.5', styles.heading)}
	>
		{@render heading()}
	</DropdownMenu.GroupHeading>
	{@render children()}
</DropdownMenu.Group>
