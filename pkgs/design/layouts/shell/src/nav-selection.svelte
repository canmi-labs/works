<script lang="ts">
	/**
	 * A list's selection drawn once under the page being read, springing from the row it stood on to
	 * the one pressed as the press is made, at once where less motion is asked. Its rows draw their
	 * own wash under the pointer alone, `lifted` on ./nav-link.svelte. spec/design/layouts.md, "A
	 * list's selection glides to the page pressed".
	 */
	import * as stylex from '@stylexjs/stylex';
	import { tick } from 'svelte';
	import { spring, stilled } from '@canmi/kit/motion';
	import { framed } from '../../../styles/src/framed.js';

	let {
		at,
		rows,
		glide = true,
	}: {
		/** The address the list marks, the selection moving each time it changes. */
		at: string | undefined;
		/** What tells the list's rows and their order, the marked one found again as it changes. */
		rows?: string;
		/** Whether the selection glides to the page pressed, the reader's switch the app keeps. */
		glide?: boolean;
	} = $props();

	/** How far a row's wash stands in from its top and bottom, as ./nav-link.svelte draws it. */
	const INSET = 2;

	let node: HTMLSpanElement | undefined = $state();
	let top = $state(0);
	let height = $state(0);
	let shown = $state(false);
	let stop = () => {};

	/** The row the list marks now, the page itself before a page it stands under. */
	function marked(): HTMLElement | null {
		const list = node?.parentElement;
		return (
			list?.querySelector<HTMLElement>('[aria-current="page"]') ??
			list?.querySelector<HTMLElement>('[aria-current="true"]') ??
			null
		);
	}

	$effect(() => {
		void at;
		void rows;
		// Measured once the rows have taken the mark, which they do in the same update.
		void tick().then(() => {
			const row = marked();
			stop();
			if (!row) {
				shown = false;
				return;
			}
			const to = { top: row.offsetTop + INSET, height: row.offsetHeight - INSET * 2 };
			if (!shown || stilled() || !glide) {
				[top, height, shown] = [to.top, to.height, true];
				// The rows hand their own wash over now, as the selection stands to draw it.
				node?.parentElement?.setAttribute('data-glides', '');
				return;
			}
			const from = { top, height };
			stop = spring((progress) => {
				top = from.top + (to.top - from.top) * progress;
				height = from.height + (to.height - from.height) * progress;
			});
		});
		return () => stop();
	});

	$effect(() => () => node?.parentElement?.removeAttribute('data-glides'));

	const styles = stylex.create({
		wash: { backgroundColor: 'var(--interaction-muted)' },
		hidden: { visibility: 'hidden' },
	});
</script>

<span
	bind:this={node}
	aria-hidden="true"
	{...framed(
		'pointer-events-none absolute inset-x-0 top-0 rounded-control',
		styles.wash,
		!shown && styles.hidden,
	)}
	style:transform="translateY({top}px)"
	style:height="{height}px"
></span>
