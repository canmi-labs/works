<script lang="ts">
	/**
	 * The page for an error a server answered with a number, the number, a hairline and a sentence
	 * in the middle, the sentence breaking at its own side alone, and the way out at its foot.
	 * Which page an error is, and the protocol's names, are @canmi/web/error's. See lib's
	 * spec/design/components.md, "An error page". Copied into src/error.html, held by its test.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { fontSize, fontWeight, lineHeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { WORDS } from './words.js';

	let {
		status,
		name,
		message,
		offer,
	}: {
		status: number;
		/** The protocol's name for the status, which a reader hears after the number. */
		name: string;
		/** The page's own sentence, never the error's message, which is for the log. */
		message?: string;
		/** The way out, at the page's foot. */
		offer: Snippet;
	} = $props();

	/** A status with a sentence of its own says it, and any other the failure's. */
	const OWN: Readonly<Record<number, string>> = { 404: WORDS.missing, 410: WORDS.gone };
	const said = $derived(message ?? OWN[status] ?? WORDS.failed);

	/**
	 * The sentence's box drawn in to its widest line once it breaks, as a box keeps the width it
	 * broke at, so the number and the sentence stay centered as one.
	 */
	const hug: Attachment<HTMLElement> = (node) => {
		const fit = () => {
			node.style.width = '';
			const range = document.createRange();
			range.selectNodeContents(node);
			const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
			if (new Set(lines.map(({ top }) => Math.round(top))).size < 2) return;
			const widest =
				Math.max(...lines.map(({ right }) => right)) - Math.min(...lines.map(({ left }) => left));
			const inset = parseFloat(getComputedStyle(node).paddingLeft);
			node.style.width = `${Math.ceil(widest + inset) + 1}px`;
		};
		fit();
		void document.fonts?.ready.then(fit);
		addEventListener('resize', fit);
		return () => removeEventListener('resize', fit);
	};

	const styles = stylex.create({
		/** The number, and the rule between it and the sentence. */
		status: {
			flexShrink: 0,
			borderColor: 'var(--border-default)',
			fontSize: '1.5rem', // unnamed: the page's one large thing, written once
			lineHeight: '3.0625rem', // unnamed: one box for the number and the sentence
			fontWeight: fontWeight.medium,
			color: 'var(--foreground-strong)',
		},
		/** Centered on the number's box, breaking where it does not fit into lines of one length. */
		message: {
			minWidth: 0,
			fontSize: fontSize.body,
			lineHeight: lineHeight.relaxed,
			textWrap: 'balance',
			color: 'var(--foreground-default)',
		},
		offer: {
			fontSize: fontSize.label,
			color: 'var(--foreground-muted)',
		},
	});
</script>

<!-- Filling what src/lib/design/page.svelte leaves inside its inset, in the frame or not. -->
<div class="relative flex grow items-center justify-center">
	<div class="flex items-center">
		<h1 {...framed('border-r pr-6', styles.status)}>
			<!-- The space as data: Svelte trims it as markup, and a reader heard one word. -->
			{status}<span class="sr-only">{` ${name}`}</span>
		</h1>
		<p {@attach hug} {...framed('pl-6', styles.message)}>{said}</p>
	</div>
	<p {...framed('absolute right-0 bottom-4 left-0 text-center', styles.offer)}>
		{@render offer()}
	</p>
</div>
