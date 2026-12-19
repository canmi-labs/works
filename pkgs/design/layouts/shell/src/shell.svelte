<script lang="ts">
	/**
	 * A page's whole frame: the sidebar, the top bar with its three places, and the page between
	 * them, the one region that scrolls; narrow, the regions stack into one column. From lib's
	 * spec/design/layouts.md, "The shell".
	 */
	import * as stylex from '@stylexjs/stylex';
	import MenuIcon from '@tabler/icons-svelte-runes/icons/menu-2';
	import FoldIcon from '@tabler/icons-svelte-runes/icons/chevron-left-pipe';
	import { pursue } from '@canmi/kit/motion';
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import IconButton from '../../../components/icon/src/icon-button.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { folding, tellRail } from './folding.js';

	let {
		label,
		density = 'regular',
		span = 'sidebar',
		corner,
		head,
		nav,
		foot,
		start,
		center,
		end,
		children,
		main = $bindable(),
		onscroll,
		onpagesscroll,
		afterNavigate,
		folded = false,
		onfold,
	}: {
		/** The sidebar's name, for assistive technology. */
		label: string;
		/** The top bar's height: `regular` 4rem, `compact` 3.5rem. */
		density?: 'regular' | 'compact';
		/** Which bar runs the whole edge: the sidebar top to bottom, or the top bar side to side. */
		span?: 'sidebar' | 'bar';
		/** The bar's first thing, before `start`, where the bar spans: a name, a mark. */
		corner?: Snippet;
		/** The sidebar's head, as tall as the top bar: finding, for one. A sidebar may have none. */
		head?: Snippet;
		/** The sidebar's pages, which scroll on their own where they outgrow it. */
		nav: Snippet;
		/** What stands under the pages, at the sidebar's foot. */
		foot?: Snippet;
		/** The top bar's left place. */
		start?: Snippet;
		/** The top bar's middle, centered whatever the sides hold. */
		center?: Snippet;
		/** The top bar's right place. */
		end?: Snippet;
		/** The page. */
		children: Snippet;
		/** The region that scrolls, for an app that keeps its place. */
		main?: HTMLElement;
		onscroll?: (event: Event) => void;
		/** The sidebar's pages scrolled, for an app that keeps their place too. */
		onpagesscroll?: (event: Event) => void;
		/** Calls back after each move to another page, as SvelteKit's `afterNavigate`, which it is. */
		afterNavigate: (callback: () => void) => void;
		/** Whether a wide screen's sidebar stands folded to its icons, kept by the app. */
		folded?: boolean;
		/** Asks the app to fold or unfold it, its button at the head's end only where given. */
		onfold?: (folded: boolean) => void;
	} = $props();

	/** How near the list's right edge the pointer draws its scrollbar, and whether it is there. */
	const NEAR_PX = 24;
	let near = $state(false);

	/** Whether the screen is wide, and on a narrow one whether the sidebar is drawn over the page. */
	let wide = $state(true);
	let drawn = $state(false);
	// A narrow screen's drawer is always whole, whatever a wide one's sidebar is.
	tellRail(() => folded && wide);
	afterNavigate(() => (drawn = false));
	$effect(() => {
		const query = matchMedia('(min-width: 48rem)');
		const read = () => {
			wide = query.matches;
			if (wide) drawn = false;
		};
		read();
		query.addEventListener('change', read);
		return () => query.removeEventListener('change', read);
	});
	/** Whether the drawer was just put away, its edge still standing for Safari to read again. */
	let closing = $state(false);
	let was = false;
	$effect(() => {
		if (was && !drawn) {
			closing = true;
			const done = setTimeout(() => (closing = false), 1000);
			was = drawn;
			return () => clearTimeout(done);
		}
		was = drawn;
	});
	// The page under an open drawer stays where it is.
	$effect(() => {
		document.documentElement.style.overflow = drawn ? 'hidden' : '';
	});

	/** How wide the sidebar stands, and folded, a page's wash in it as wide as it is tall, 34px. */
	const WIDTH_REM = 15;
	const RAIL_REM = 3.6875;

	let aside = $state<HTMLElement>();
	let header = $state<HTMLElement>();
	/**
	 * How far it is folded, the one value the sidebar, the bar and the page all move by. At rest the
	 * styles hold their places and nothing is written on them.
	 */
	const fold = pursue(
		untrack(() => Number(folded)),
		(value) => {
			const left = `${WIDTH_REM - (WIDTH_REM - RAIL_REM) * value}rem`;
			aside?.style.setProperty('--folded', `${value}`);
			aside?.setAttribute('data-folding', '');
			if (header && !spans) header.style.left = left;
			if (main) main.style.left = left;
		},
		() => {
			aside?.style.removeProperty('--folded');
			aside?.removeAttribute('data-folding');
			if (header) header.style.left = '';
			if (main) main.style.left = '';
		},
	);
	$effect(() => {
		const to = Number(folded);
		// A narrow screen's drawer is whole, so a change there has nothing to move.
		if (wide) untrack(() => fold.send(to));
		else untrack(() => fold.put(to));
	});
	$effect(() => fold.stop);

	const styles = stylex.create({
		/** The sidebar folded, read by everything in it through ./folding.ts. */
		folded: { '--folded': { default: '0', '@media (min-width: 48rem)': '1' } },
		/** What stands beside the sidebar, beside it folded. */
		beside: { left: { default: null, '@media (min-width: 48rem)': '3.6875rem' } },
		/** The head's inset, and folded the fold button's in the sidebar's middle. */
		head: {
			paddingInlineStart: 'calc((1 - var(--folded, 0)) * 0.75rem)',
			paddingInlineEnd: 'calc(0.75rem + var(--folded, 0) * 0.0625rem)',
		},
		/** The fold icon, turned over to point the other way as it folds. */
		turns: { transform: 'scaleX(calc(1 - 2 * var(--folded, 0)))' },
		/** The app's own head while folded, unseen and out of the pointer's way, a key still in it. */
		away: { pointerEvents: 'none' },
		sidebar: {
			// On the bar's surface, the two bars one layer above the page.
			backgroundColor: 'var(--background-surface)',
			borderColor: 'var(--border-subtle)',
			// Narrow, a drawer off the left edge until drawn, sliding in where the reader moves.
			width: {
				default: 'min(18rem, 85vw)',
				'@media (min-width: 48rem)': 'calc(15rem - var(--folded, 0) * 11.3125rem)',
			},
			transform: { default: 'translateX(-100%)', '@media (min-width: 48rem)': 'none' },
			transitionProperty: 'transform',
			transitionDuration: { default: '220ms', ':is([data-motion=reduce] *)': '0s' },
			transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
			// Narrow, the page runs under the browser's own bars, so the drawer keeps clear of them.
			paddingTop: { default: 'env(safe-area-inset-top)', '@media (min-width: 48rem)': 0 },
			paddingBottom: { default: 'env(safe-area-inset-bottom)', '@media (min-width: 48rem)': 0 },
		},
		drawn: { transform: 'none' },
		/** Over the page while the drawer is drawn, closing it at a press. */
		scrim: {
			backgroundColor: 'rgb(0 0 0 / 0.4)',
			opacity: 0,
			pointerEvents: 'none',
			transitionProperty: 'opacity',
			transitionDuration: { default: '220ms', ':is([data-motion=reduce] *)': '0s' },
		},
		scrimDrawn: { opacity: 1, pointerEvents: 'auto' },
		/** The page's bottom edge while the drawer is drawn, on the drawer's surface. */
		edge: { backgroundColor: 'var(--background-base)' },
		edgeDrawn: { backgroundColor: 'var(--background-surface)' },
		nav: {
			paddingInline: '0.75rem',
			paddingTop: '0.25rem',
			paddingBottom: '0.75rem',
			// Its scrollbar unseen, its room kept so nothing moves, until the pointer comes near it.
			scrollbarColor: 'transparent transparent',
			transitionProperty: 'scrollbar-color',
			transitionDuration: '160ms',
		},
		/** Folded, the list scrolls with no scrollbar, which would take its width. */
		navFolded: { scrollbarWidth: { default: null, '@media (min-width: 48rem)': 'none' } },
		/** The pointer near the list's edge, where its scrollbar is looked for, drawing it. */
		near: { scrollbarColor: 'var(--border-strong) transparent' },
		/** With no head over them, the pages stand off the sidebar's top by its inset. */
		navAlone: { paddingTop: '0.75rem' },
		bar: {
			gridTemplateColumns: '1fr auto 1fr',
			// A layer above the page, as a card is, so lighter than it in either theme.
			backgroundColor: 'var(--background-surface)',
			borderBottomColor: 'var(--border-subtle)',
			top: 0,
			right: { default: null, '@media (min-width: 48rem)': 0 },
			left: { default: null, '@media (min-width: 48rem)': '15rem' },
			paddingInline: { default: '1rem', '@media (min-width: 48rem)': '2rem' },
			// Narrow, as tall again as the browser's bar above it, which the page runs under.
			boxSizing: { default: 'content-box', '@media (min-width: 48rem)': 'border-box' },
			paddingTop: { default: 'env(safe-area-inset-top)', '@media (min-width: 48rem)': 0 },
		},
		/** The bar across the whole width, its places as in the cut bar. */
		barSpans: { left: { default: null, '@media (min-width: 48rem)': 0 } },
		startSpans: { gap: '1rem' },
		main: {
			right: { default: null, '@media (min-width: 48rem)': 0 },
			bottom: { default: null, '@media (min-width: 48rem)': 0 },
			left: { default: null, '@media (min-width: 48rem)': '15rem' },
		},
		/** The top bar's height, and the sidebar's head beside it. */
		tallRegular: { height: '4rem' },
		tallCompact: { height: '3.5rem' },
		/** What stands under the bar starts at its foot. */
		belowRegular: { top: { default: null, '@media (min-width: 48rem)': '4rem' } },
		belowCompact: { top: { default: null, '@media (min-width: 48rem)': '3.5rem' } },
	});

	const regular = $derived(density === 'regular');
	const spans = $derived(span === 'bar');
	const tall = $derived(regular ? styles.tallRegular : styles.tallCompact);
	const below = $derived(regular ? styles.belowRegular : styles.belowCompact);
</script>

{#snippet sidebar()}
	<aside
		bind:this={aside}
		aria-label={label}
		{...framed(
			'flex flex-col border-r fixed inset-y-0 left-0 z-50 overflow-x-clip md:z-30',
			styles.sidebar,
			folded && styles.folded,
			drawn && styles.drawn,
			spans && below,
		)}
		inert={!wide && !drawn}
	>
		{#if head || onfold}
			<!-- Narrow, the drawer's head is the bar's left place, which the bar leaves out there. -->
			<div {...framed('flex shrink-0 items-center', tall, styles.head)}>
				<!-- A key reaching it folded, as finding's own, unfolds the sidebar around it. -->
				<div
					onfocusin={() => folded && onfold?.(false)}
					{...framed(
						'hidden min-w-0 flex-1 items-center md:flex',
						folding.words,
						folded && styles.away,
					)}
				>
					{@render head?.()}
				</div>
				{#if onfold}
					<span class="ml-2 hidden shrink-0 md:flex">
						<IconButton
							label={folded ? 'Unfold the sidebar' : 'Fold the sidebar'}
							onclick={() => onfold?.(!folded)}
						>
							<span {...framed('flex', styles.turns)}>
								<FoldIcon size={18} aria-hidden="true" />
							</span>
						</IconButton>
					</span>
				{/if}
				<div class="flex min-w-0 items-center px-3 md:hidden">{@render start?.()}</div>
			</div>
		{/if}
		<div
			data-sidebar-pages
			onscroll={onpagesscroll}
			onpointermove={(event) => {
				const edge = event.currentTarget.getBoundingClientRect().right;
				near = edge - event.clientX <= NEAR_PX;
			}}
			onpointerleave={() => (near = false)}
			{...framed(
				'relative flex-1 overflow-x-hidden overflow-y-auto',
				styles.nav,
				!head && !onfold && styles.navAlone,
				near && styles.near,
				folded && styles.navFolded,
			)}
		>
			{@render nav()}
		</div>
		{@render foot?.()}
	</aside>
{/snippet}

{#snippet bar()}
	<header
		bind:this={header}
		{...framed(
			'grid items-center gap-x-4 gap-y-0 border-b sticky z-30 md:fixed',
			styles.bar,
			tall,
			folded && styles.beside,
			spans && styles.barSpans,
		)}
	>
		<div {...framed('flex min-w-0 items-center justify-self-start', spans && styles.startSpans)}>
			<!-- Drawn by the server too, so a narrow page's first frame already holds it. -->
			<span class="-ml-1.5 shrink-0 md:hidden">
				<IconButton label="Open the menu" onclick={() => (drawn = true)}>
					<MenuIcon size={18} aria-hidden="true" />
				</IconButton>
			</span>
			{#if spans && corner}
				<div class="flex shrink-0 items-center">{@render corner()}</div>
			{/if}
			<div class="hidden min-w-0 items-center md:flex">{@render start?.()}</div>
		</div>
		<div class="flex min-w-0 items-center justify-self-center">{@render center?.()}</div>
		<div class="flex min-w-0 items-center justify-self-end gap-2">{@render end?.()}</div>
	</header>
{/snippet}

<svelte:window onkeydown={(event) => drawn && event.key === 'Escape' && (drawn = false)} />

<!-- The bar first, so a narrow page stands it on top, the sidebar a drawer over the page. -->
<div class="contents" inert={drawn}>{@render bar()}</div>
<button
	type="button"
	aria-label="Close the menu"
	tabindex="-1"
	onclick={() => (drawn = false)}
	{...framed('fixed inset-0 z-40 md:hidden', styles.scrim, drawn && styles.scrimDrawn)}
></button>
{@render sidebar()}
{#if drawn || closing}
	<!-- Safari colors its own bar from the page's bottom edge and keeps the color once the edge is
	gone, so the edge stands as the drawer while drawn and as the page a moment after. -->
	<div
		aria-hidden="true"
		{...framed(
			'fixed inset-x-0 bottom-0 z-50 h-3 md:hidden',
			styles.edge,
			drawn && styles.edgeDrawn,
		)}
	></div>
{/if}
<main
	id="content"
	tabindex="-1"
	inert={drawn}
	bind:this={main}
	{onscroll}
	{...framed(
		'static md:fixed md:overflow-y-auto md:overscroll-contain',
		styles.main,
		folded && styles.beside,
		below,
	)}
>
	<!-- The page holds its own inset, src/lib/design/page.svelte, so the frame gives none. -->
	<div class="flex min-h-full flex-col">{@render children()}</div>
</main>
