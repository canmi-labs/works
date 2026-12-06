<script lang="ts">
	/**
	 * The page for an error a server answered with a number, the number, a hairline and a sentence
	 * in the middle of the page, the way out at its foot, or under them on an upright phone.
	 * Which page an error is, and the protocol's names, are @canmi/web/error's. See lib's
	 * spec/design/components.md, "An error page". Copied into src/error.html, held by its test.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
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

	/** A phone held upright, where the way out stands under the sentence rather than at the foot. */
	const UPRIGHT = '@media (max-width: 48rem) and (orientation: portrait)';

	const styles = stylex.create({
		/** On an upright phone the box the way out hangs under. */
		said: { position: { default: 'static', [UPRIGHT]: 'relative' } },
		status: {
			flexShrink: 0,
			fontSize: '1.5rem', // unnamed: the page's one large thing, written once
			lineHeight: '3.0625rem', // unnamed: one box for the number and the sentence
			fontWeight: fontWeight.medium,
			color: 'var(--foreground-strong)',
		},
		// The rule beside the number as tall as the sentence, which breaks at its own side alone.
		message: {
			display: 'flex',
			alignItems: 'center',
			minWidth: 0,
			minHeight: '3.0625rem',
			borderLeftWidth: '1px',
			borderLeftStyle: 'solid',
			borderColor: 'var(--border-default)',
			fontSize: fontSize.body,
			lineHeight: lineHeight.relaxed,
			textWrap: 'pretty',
			color: 'var(--foreground-default)',
		},
		// At the page's foot, or on an upright phone a step under the sentence, its width the page's.
		offer: {
			position: 'absolute',
			top: { default: 'auto', [UPRIGHT]: '100%' },
			bottom: { default: '1rem', [UPRIGHT]: 'auto' },
			left: { default: 0, [UPRIGHT]: '50%' },
			right: { default: 0, [UPRIGHT]: 'auto' },
			width: { default: 'auto', [UPRIGHT]: 'max-content' },
			maxWidth: { default: 'none', [UPRIGHT]: 'calc(100vw - 2rem)' },
			marginTop: { default: 0, [UPRIGHT]: '1.5rem' },
			transform: { default: 'none', [UPRIGHT]: 'translateX(-50%)' },
			textAlign: 'center',
			textWrap: 'pretty',
			fontSize: fontSize.label,
			color: 'var(--foreground-muted)',
		},
	});
</script>

<!-- Filling what src/lib/design/page.svelte leaves inside its inset, in the frame or not. -->
<div class="relative flex grow items-center justify-center">
	<div {...framed('flex items-center', styles.said)}>
		<h1 {...framed('pr-6', styles.status)}>
			<!-- The space as data: Svelte trims it as markup, and a reader heard one word. -->
			{status}<span class="sr-only">{` ${name}`}</span>
		</h1>
		<p {...framed('pl-6', styles.message)}>{said}</p>
		<p {...stylex.attrs(styles.offer)}>{@render offer()}</p>
	</div>
</div>
