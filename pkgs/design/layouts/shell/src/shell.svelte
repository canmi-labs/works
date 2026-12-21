<script lang="ts">
	/**
	 * A page's whole frame: the sidebar, the top bar with its three places, and the page between
	 * them, the one region that scrolls; narrow, the regions stack into one column. From lib's
	 * spec/design/layouts.md, "The shell".
	 */
	import * as stylex from '@stylexjs/stylex';
	import MenuIcon from '@tabler/icons-svelte-runes/icons/menu-2';
	import CaretLeftIcon from '@tabler/icons-svelte-runes/icons/caret-left-filled';
	import CaretRightIcon from '@tabler/icons-svelte-runes/icons/caret-right-filled';
	import FoldIcon from '@tabler/icons-svelte-runes/icons/layout-sidebar-right-filled';
	import UnfoldIcon from '@tabler/icons-svelte-runes/icons/layout-sidebar-filled';
	import PinIcon from '@tabler/icons-svelte-runes/icons/pin';
	import PinFilledIcon from '@tabler/icons-svelte-runes/icons/pin-filled';
	import { pursue } from '@canmi/kit/motion';
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import IconButton from '../../../components/icon/src/icon-button.svelte';
	import { framed } from '../../../styles/src/framed.js';
	import { folding, tellRail, type Arranged } from './folding.js';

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
		hidden = false,
		width,
		onarrange,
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
		/** Whether folded it leaves the screen rather than standing as its icons, kept by the app. */
		hidden?: boolean;
		/** How wide it stands unfolded in pixels, kept by the app, 15rem where none is. */
		width?: number;
		/** Asks the app to keep what a drag on its edge left, the edge drawn only where given. */
		onarrange?: (arranged: Arranged) => void;
	} = $props();

	/** How near the list's right edge the pointer draws its scrollbar, and whether it is there. */
	const NEAR_PX = 24;
	let near = $state(false);

	/** Whether the screen is wide, and on a narrow one whether the sidebar is drawn over the page. */
	let wide = $state(true);
	let drawn = $state(false);
	// A narrow screen's drawer is always whole, whatever a wide one's sidebar is.
	tellRail(() => rail && wide);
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

	/**
	 * How wide the sidebar stands at least and at most, and folded, a page's wash in it as wide as it
	 * is tall, 34px, in pixels as a drag reads them.
	 */
	const LEAST_PX = 240;
	const MOST_PX = 480;
	const RAIL_PX = 59;
	/** How far the pointer moves before a press on the edge is a drag. */
	const DRAG_PX = 3;
	/** How far the sidebar drawn over the page stands in from the screen's edges, 0.375rem. */
	const LIFT_PX = 6;

	/**
	 * A drag on the edge while it lasts: the shape it began in, the one letting go would leave, which
	 * way that folds it where it would, and how wide it was last dragged.
	 */
	interface Drag {
		from: Arranged;
		to: Arranged;
		toward: 'in' | 'out' | undefined;
		across: number;
		moved: boolean;
		/** Begun on the sidebar drawn over the page, which a widening leaves there. */
		peeked: boolean;
	}
	let dragging = $state<Drag>();
	/** The sidebar as drawn while dragged, widened as it goes, its shape kept as a fold is shown. */
	const drawnAs = $derived(
		dragging?.moved
			? dragging.toward
				? { ...dragging.from, width: dragging.across }
				: dragging.to
			: undefined,
	);
	const shownWidth = $derived(drawnAs?.width ?? width ?? LEAST_PX);
	const shownFolded = $derived(drawnAs?.folded ?? folded);
	/** Folded to its icons, or gone from the screen, as it is drawn now. */
	const rail = $derived(shownFolded && !(drawnAs?.hidden ?? hidden));
	const gone = $derived(shownFolded && (drawnAs?.hidden ?? hidden));

	/**
	 * Gone off the screen, whether it is drawn over the page a while, as the pointer rests by the
	 * screen's edge or on the button that brings it back, until the pointer leaves it.
	 */
	let peeking = $state(false);
	$effect(() => {
		if (!gone || !wide) peeking = false;
	});
	/** How long the pointer rests before it is drawn over the page, and is away before it goes. */
	const PEEK_MS = 200;
	const LEAVE_MS = 300;
	/** How long it stays drawn over the page once widened there, for the pointer to come back. */
	const WIDENED_MS = 2000;
	let lingers = 0;
	let waiting: ReturnType<typeof setTimeout> | undefined;
	function approach() {
		clearTimeout(waiting);
		if (!gone || !wide || dragging) return;
		if (!peeking) waiting = setTimeout(() => (peeking = true), PEEK_MS);
	}
	function withdraw() {
		clearTimeout(waiting);
		if (!peeking || dragging || holding()) return;
		const wait = Math.max(LEAVE_MS, lingers - Date.now());
		waiting = setTimeout(() => (peeking = false), wait);
	}
	$effect(() => () => clearTimeout(waiting));
	/** Whether a menu opened from the sidebar stands open, which keeps it drawn over the page. */
	function holding() {
		return !!aside?.querySelector('[aria-expanded="true"], [data-state="open"]');
	}
	let within = false;
	$effect(() => {
		// A menu closed with the pointer away from the sidebar lets it go as leaving it would.
		if (!peeking || !aside) return;
		const watch = new MutationObserver(() => within || withdraw());
		watch.observe(aside, { subtree: true, attributeFilter: ['aria-expanded', 'data-state'] });
		return () => watch.disconnect();
	});

	let aside = $state<HTMLElement>();
	let header = $state<HTMLElement>();
	let handle = $state<HTMLElement>();
	/**
	 * How far it is folded to its icons, how far it is gone and how far it is drawn back over the
	 * page while gone, the values the sidebar, the bar, the page and the edge all move by. At rest
	 * the styles hold their places and nothing is written.
	 */
	let foldAt = untrack(() => Number(rail));
	let goneAt = untrack(() => Number(gone));
	let peekAt = 0;
	let liftAt = 0;
	let foldTo = foldAt;
	let goneTo = goneAt;
	let peekTo = 0;
	let liftTo = 0;
	function draw() {
		const across = untrack(() => shownWidth);
		const edge = across - (across - RAIL_PX) * foldAt;
		const out = goneAt * (1 - peekAt);
		aside?.style.setProperty('--folded', `${foldAt}`);
		aside?.style.setProperty('--gone', `${out}`);
		aside?.style.setProperty('--lift', `${liftAt}`);
		aside?.setAttribute('data-folding', '');
		if (header && !spans) header.style.left = `${edge * (1 - goneAt)}px`;
		if (main) main.style.left = `${edge * (1 - goneAt)}px`;
		// The edge stands on the window's while it peeks, in from the sidebar's own by its inset.
		if (handle) handle.style.left = `${edge * (1 - out) - LIFT_PX * liftAt}px`;
	}
	function settle() {
		if (foldAt !== foldTo || goneAt !== goneTo || peekAt !== peekTo || liftAt !== liftTo) return;
		for (const name of ['--folded', '--gone', '--lift']) aside?.style.removeProperty(name);
		aside?.removeAttribute('data-folding');
		for (const one of [header, main, handle]) if (one) one.style.left = '';
	}
	const peek = pursue(
		0,
		(value) => {
			peekAt = value;
			draw();
		},
		() => {
			peekAt = peekTo;
			settle();
		},
	);
	/** How far it stands as a window over the page, inset from the screen's edges, as it peeks. */
	const lift = pursue(
		0,
		(value) => {
			liftAt = value;
			draw();
		},
		() => {
			liftAt = liftTo;
			settle();
		},
	);
	$effect(() => {
		// Kept by its pin, its edges meet the screen's again as the page moves aside for it.
		const to = peeking ? 1 : gone ? undefined : 0;
		untrack(() => {
			if (to === undefined) return;
			liftTo = to;
			if (wide) lift.send(to);
			else lift.put(to);
		});
	});
	$effect(() => {
		// Brought back for good from over the page, it stays drawn as it is until the page has moved.
		const to = peeking ? 1 : gone ? 0 : undefined;
		untrack(() => {
			if (to === undefined) return;
			peekTo = to;
			if (wide) peek.send(to);
			else peek.put(to);
		});
	});
	const fold = pursue(
		foldAt,
		(value) => {
			foldAt = value;
			draw();
		},
		() => {
			foldAt = foldTo;
			settle();
		},
	);
	const away = pursue(
		goneAt,
		(value) => {
			goneAt = value;
			draw();
		},
		() => {
			goneAt = goneTo;
			// Off the screen it takes at once the shape the button brings it back in, unfolded.
			if (goneAt === 1 && foldTo !== 0) {
				foldTo = 0;
				fold.put(0);
			}
			// Back for good, what drew it over the page is let go.
			if (goneAt === 0 && peekTo !== 0) {
				peekTo = 0;
				peek.put(0);
			}
			settle();
		},
	);
	$effect(() => {
		const toFold = Number(rail);
		const toGo = Number(gone);
		untrack(() => {
			// A narrow screen's drawer is whole, so a change there has nothing to move.
			if (!wide) {
				[foldTo, goneTo] = [toFold, toGo];
				fold.put(toFold);
				away.put(toGo);
				return;
			}
			if (toGo) {
				// It leaves in the shape it stands in.
				goneTo = 1;
				away.send(1);
				return;
			}
			foldTo = toFold;
			// Coming back from off the screen it takes its shape there, unseen.
			if (goneAt === 1) fold.put(toFold);
			else fold.send(toFold);
			goneTo = 0;
			away.send(0);
		});
	});
	$effect(() => () => {
		fold.stop();
		away.stop();
		peek.stop();
		lift.stop();
	});

	/**
	 * What letting go at `x` would leave, by the zone it stands in. Widening is drawn as it goes; a
	 * fold or an unfold is shown over the sidebar's place until let go.
	 */
	function zone(x: number, { from, across, peeked }: Drag): Pick<Drag, 'to' | 'toward' | 'across'> {
		if (x >= (LEAST_PX + RAIL_PX) / 2) {
			// Drawn over the page its edge stands in from the sidebar's own by the window's inset.
			const wide = Math.min(MOST_PX, Math.max(LEAST_PX, x + (peeked ? LIFT_PX : 0)));
			// Drawn over the page it is only widened, staying there until kept by its pin.
			if (peeked) return { to: { ...from, width: wide }, toward: undefined, across: wide };
			// Dragged out of the hidden shape, the icons are the folded shape again.
			const to = { folded: false, hidden: !from.folded && from.hidden, width: wide };
			return { to, toward: from.folded ? 'out' : undefined, across: wide };
		}
		const to = { folded: true, hidden: false, width: from.width };
		if (x >= RAIL_PX / 2) {
			const stays = from.folded && !from.hidden;
			return { to, toward: stays ? undefined : from.folded && !peeked ? 'out' : 'in', across };
		}
		if (from.folded && from.hidden && !peeked) return { to: from, toward: undefined, across };
		return { to: { ...to, hidden: true }, toward: 'in', across };
	}
	function press(event: PointerEvent) {
		if (event.button !== 0 || !onarrange) return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		clearTimeout(waiting);
		const from = { folded, hidden, width: width ?? LEAST_PX };
		dragging = {
			from,
			to: from,
			toward: undefined,
			across: from.width,
			moved: false,
			peeked: peeking,
		};
		document.documentElement.setAttribute('data-sidebar-dragging', '');
		startX = event.clientX;
	}
	let startX = 0;
	function drag(event: PointerEvent) {
		if (!dragging) return;
		if (!dragging.moved && Math.abs(event.clientX - startX) < DRAG_PX) return;
		dragging = { ...dragging, ...zone(event.clientX, dragging), moved: true };
	}
	function letGo() {
		const done = dragging;
		dragging = undefined;
		document.documentElement.removeAttribute('data-sidebar-dragging');
		if (!done?.moved) return;
		// Let go anywhere but where it widens, what was drawn over the page goes.
		if (done.peeked && done.toward) peeking = false;
		else if (done.peeked) {
			lingers = Date.now() + WIDENED_MS;
			if (!aside?.matches(':hover') && !handle?.matches(':hover')) withdraw();
		}
		onarrange?.(done.to);
	}

	const styles = stylex.create({
		/** The sidebar folded, read by everything in it through ./folding.ts. */
		folded: { '--folded': { default: '0', '@media (min-width: 48rem)': '1' } },
		/** What stands beside the sidebar, beside it folded, and at the screen's edge with it gone. */
		beside: { left: { default: null, '@media (min-width: 48rem)': '3.6875rem' } },
		flush: { left: { default: null, '@media (min-width: 48rem)': 0 } },
		/** The sidebar gone off the screen, read as it moves there, and drawn back over the page. */
		gone: { '--gone': { default: '0', '@media (min-width: 48rem)': '1' } },
		peeking: {
			'--lift': { default: '0', '@media (min-width: 48rem)': '1' },
			overflowX: { default: null, '@media (min-width: 48rem)': 'visible' },
		},
		/** The head's inset, and folded the fold button's in the sidebar's middle. */
		head: {
			paddingInlineStart: 'calc((1 - var(--folded, 0)) * 0.75rem)',
			paddingInlineEnd: 'calc(0.75rem + var(--folded, 0) * 0.0625rem)',
		},
		/** The app's own head while folded, unseen and out of the pointer's way, a key still in it. */
		away: { pointerEvents: 'none' },
		sidebar: {
			// Its surface is ./ground below, which stands in from the edges as it peeks.
			backgroundColor: 'transparent',
			// Narrow, a drawer off the left edge until drawn, sliding in where the reader moves.
			width: {
				default: 'min(18rem, 85vw)',
				'@media (min-width: 48rem)':
					'calc(var(--sidebar-width) - var(--folded, 0) * (var(--sidebar-width) - 3.6875rem))',
			},
			transform: {
				default: 'translateX(-100%)',
				'@media (min-width: 48rem)': 'translateX(calc(var(--gone, 0) * -100%))',
			},
			transitionProperty: 'transform',
			// Wide, it moves by the values drawn on it frame by frame, which a transition would lag.
			transitionDuration: {
				default: '220ms',
				':is([data-motion=reduce] *)': '0s',
				'@media (min-width: 48rem)': '0s',
			},
			transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
			// Narrow, the page runs under the browser's own bars, so the drawer keeps clear of them.
			paddingTop: { default: 'env(safe-area-inset-top)', '@media (min-width: 48rem)': 0 },
			paddingBottom: { default: 'env(safe-area-inset-bottom)', '@media (min-width: 48rem)': 0 },
		},
		drawn: { transform: 'none' },
		/** Standing in the macOS window's corner, a squircle of 1.5rem, by the window's inset. */
		window: { '--outer-radius': '1.5rem', '--inset': '0.375rem' },
		/**
		 * The sidebar's surface, on the bar's, the two bars one layer above the page. Peeking it stands
		 * in from the screen's edges as a window, rounded, ruled and lifted, its content where it was.
		 */
		ground: {
			inset: 'calc(var(--lift, 0) * 0.375rem)',
			// Nested in the window's corner as it lifts, spec/design/layouts.md.
			borderRadius:
				'calc(var(--lift, 0) * max(var(--radius-control), calc(var(--outer-radius) - var(--inset))))',
			backgroundColor: 'var(--background-surface)',
			borderWidth: '1px',
			borderStyle: 'solid',
			borderColor:
				'color-mix(in oklab, var(--border-subtle) calc(var(--lift, 0) * 100%), transparent)',
			borderRightColor: 'var(--border-subtle)',
			boxShadow:
				'0 0.5rem calc(var(--lift, 0) * 1.5rem) oklch(0 0 0 / calc(var(--lift, 0) * var(--interaction-step-4)))',
		},
		/** Over the page while the drawer is drawn, closing it at a press. */
		scrim: {
			backgroundColor: 'var(--background-scrim)',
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
			left: { default: null, '@media (min-width: 48rem)': 'var(--sidebar-width)' },
			paddingInline: { default: '1rem', '@media (min-width: 48rem)': '2rem' },
			// Narrow, as tall again as the browser's bar above it, which the page runs under.
			boxSizing: { default: 'content-box', '@media (min-width: 48rem)': 'border-box' },
			paddingTop: { default: 'env(safe-area-inset-top)', '@media (min-width: 48rem)': 0 },
		},
		/** With the sidebar gone, its button first in the bar stands in by the sidebar head's inset. */
		barGone: { paddingInlineStart: { default: null, '@media (min-width: 48rem)': '0.75rem' } },
		/** The bar across the whole width, its places as in the cut bar. */
		barSpans: { left: { default: null, '@media (min-width: 48rem)': 0 } },
		startSpans: { gap: '1rem' },
		main: {
			right: { default: null, '@media (min-width: 48rem)': 0 },
			bottom: { default: null, '@media (min-width: 48rem)': 0 },
			left: { default: null, '@media (min-width: 48rem)': 'var(--sidebar-width)' },
		},
		/** The sidebar's edge, a press there dragging it, a finger's slip wide, over its border. */
		grip: {
			left: 'var(--sidebar-width)',
			width: '0.75rem',
			transform: 'translateX(-50%)',
			cursor: 'col-resize',
		},
		/** With the sidebar gone, the edge stands inside the screen's, and peeking, on the window's. */
		gripGone: { transform: 'none' },
		gripLifted: {
			left: 'calc(var(--sidebar-width) - 0.375rem)',
			// Along the window's straight side, from where its corners visibly leave it.
			marginBlock:
				'calc(var(--inset) + (var(--outer-radius) - var(--inset)) * var(--corner-reach, 1))',
		},
		footLifted: { clipPath: 'inset(-100vh calc(var(--lift, 0) * 0.375rem))' },
		/** The line drawn on the edge as the pointer rests on it or drags it, a beat late. */
		line: {
			left: 'calc(50% - 1px)',
			width: '2px',
			backgroundColor: 'var(--color-accent)',
			opacity: { default: 0, ':is(:hover > *)': 1, ':is([data-sidebar-dragging] *)': 1 },
			transitionProperty: 'opacity',
			transitionDuration: '120ms',
			transitionDelay: { default: '0s', ':is(:hover > *)': '150ms' },
		},
		lineGone: { left: 0 },
		/** Over the sidebar's place while letting go would fold or unfold it, its arrow the way. */
		hint: {
			borderColor: 'var(--color-accent)',
			color: 'var(--color-accent)',
			backgroundColor:
				'color-mix(in oklab, var(--status-info) var(--mix-subtle), var(--background-sheer))',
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

{#snippet pinned()}
	<PinFilledIcon size={22} aria-hidden="true" />
{/snippet}

{#snippet sidebar()}
	<aside
		bind:this={aside}
		aria-label={label}
		{...framed(
			'flex flex-col fixed inset-y-0 left-0 z-50 overflow-x-clip md:z-30',
			styles.sidebar,
			styles.window,
			rail && styles.folded,
			gone && !peeking && styles.gone,
			peeking && styles.peeking,
			drawn && styles.drawn,
			spans && below,
		)}
		style:--sidebar-width="{shownWidth}px"
		inert={wide ? gone && !peeking && !dragging : !drawn}
		onpointerenter={() => {
			within = true;
			clearTimeout(waiting);
		}}
		onpointerleave={() => {
			within = false;
			withdraw();
		}}
	>
		<div aria-hidden="true" {...framed('pointer-events-none absolute -z-1', styles.ground)}></div>
		{#if head || onfold}
			<!-- Narrow, the drawer's head is the bar's left place, which the bar leaves out there. -->
			<div {...framed('flex shrink-0 items-center', tall, styles.head)}>
				<!-- A key reaching it folded, as finding's own, unfolds the sidebar around it. -->
				<div
					onfocusin={() => rail && onfold?.(false)}
					{...framed(
						'hidden min-w-0 flex-1 items-center md:flex',
						folding.words,
						rail && styles.away,
					)}
				>
					{@render head?.()}
				</div>
				{#if onfold}
					<span class="ml-2 hidden shrink-0 md:flex">
						<IconButton
							variant="bare"
							label={rail
								? 'Unfold the sidebar'
								: peeking
									? 'Keep the sidebar'
									: 'Fold the sidebar'}
							onclick={() => onfold?.(!folded)}
							filled={peeking ? pinned : undefined}
						>
							<!-- Drawn over the page, the button keeps it there, as the bar's own would. -->
							{#if peeking}
								<PinIcon size={22} aria-hidden="true" />
							{:else}
								<!-- One icon giving way to the other as it folds, on the one fold. -->
								<span class="relative flex">
									<span {...framed('flex', folding.words)}>
										<FoldIcon size={22} aria-hidden="true" />
									</span>
									<span {...framed('absolute inset-0 flex', folding.instead)}>
										<UnfoldIcon size={22} aria-hidden="true" />
									</span>
								</span>
							{/if}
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
				rail && styles.navFolded,
			)}
		>
			{@render nav()}
		</div>
		<!-- Peeking, what runs the foot's whole width stops at the window's sides. -->
		<div {...framed('shrink-0', peeking && styles.footLifted)}>{@render foot?.()}</div>
	</aside>
{/snippet}

{#snippet bar()}
	<header
		bind:this={header}
		{...framed(
			'grid items-center gap-x-4 gap-y-0 border-b sticky z-30 md:fixed',
			styles.bar,
			tall,
			rail && styles.beside,
			gone && styles.flush,
			gone && onfold && styles.barGone,
			spans && styles.barSpans,
		)}
		style:--sidebar-width="{shownWidth}px"
	>
		<div {...framed('flex min-w-0 items-center justify-self-start', spans && styles.startSpans)}>
			<!-- Drawn by the server too, so a narrow page's first frame already holds it. -->
			<span class="-ml-1.5 shrink-0 md:hidden">
				<IconButton label="Open the menu" onclick={() => (drawn = true)}>
					<MenuIcon size={18} aria-hidden="true" />
				</IconButton>
			</span>
			{#if gone && onfold}
				<!-- The sidebar gone, the button bringing it back stands first in the bar. -->
				<span class="mr-2 hidden shrink-0 md:flex">
					<IconButton variant="bare" label="Show the sidebar" onclick={() => onfold?.(false)}>
						<UnfoldIcon size={22} aria-hidden="true" />
					</IconButton>
				</span>
			{/if}
			{#if spans && corner}
				<div class="flex shrink-0 items-center">{@render corner()}</div>
			{/if}
			<div class="hidden min-w-0 items-center md:flex">{@render start?.()}</div>
		</div>
		<div class="flex min-w-0 items-center justify-self-center">{@render center?.()}</div>
		<div class="flex min-w-0 items-center justify-self-end gap-2">{@render end?.()}</div>
	</header>
{/snippet}

<!-- Read before a menu closes on the same Escape. -->
<svelte:window
	onkeydowncapture={(event) => {
		if (event.key !== 'Escape') return;
		drawn = false;
		// Escape closing a menu opened from it leaves the sidebar where it is.
		if (!holding()) peeking = false;
	}}
/>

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
{#if onarrange}
	<!-- The sidebar's edge, dragged to widen it, fold it to its icons or take it off the screen. -->
	<div
		bind:this={handle}
		aria-hidden="true"
		onpointerdown={press}
		onpointerenter={() => (peeking ? clearTimeout(waiting) : approach())}
		onpointerleave={() => dragging || withdraw()}
		onpointermove={drag}
		onpointerup={letGo}
		onpointercancel={letGo}
		{...framed(
			'fixed inset-y-0 z-40 hidden md:block',
			styles.grip,
			styles.window,
			rail && styles.beside,
			gone && !peeking && styles.flush,
			gone && !peeking && styles.gripGone,
			peeking && styles.gripLifted,
			// Gone, the edge leaves the bar to its own controls, drawing the sidebar from under it.
			(spans || (gone && !peeking)) && below,
		)}
		style:--sidebar-width="{shownWidth}px"
	>
		<span
			{...framed(
				'pointer-events-none absolute inset-y-0',
				styles.line,
				gone && !peeking && styles.lineGone,
			)}
		></span>
	</div>
{/if}
{#if dragging?.toward}
	<!-- Letting go here folds or unfolds the sidebar, its place drawn as what would change. -->
	<div
		aria-hidden="true"
		{...framed(
			'pointer-events-none fixed inset-y-0 left-0 z-40 hidden p-1.5 md:flex',
			styles.window,
			spans && below,
		)}
		style:width="{shownFolded && !peeking ? RAIL_PX : shownWidth}px"
	>
		<div
			{...framed(
				'flex flex-1 items-center justify-center rounded-nested-squircle border-2 border-dashed',
				styles.hint,
			)}
		>
			{#if dragging.toward === 'in'}
				<CaretLeftIcon size={22} aria-hidden="true" />
			{:else}
				<CaretRightIcon size={22} aria-hidden="true" />
			{/if}
		</div>
	</div>
{/if}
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
		rail && styles.beside,
		gone && styles.flush,
		below,
	)}
	style:--sidebar-width="{shownWidth}px"
>
	<!-- The page holds its own inset, src/lib/design/page.svelte, so the frame gives none. -->
	<div class="flex min-h-full flex-col">{@render children()}</div>
</main>
