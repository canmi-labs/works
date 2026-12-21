<script lang="ts">
	/**
	 * A settings card that is its own form, one setting or a few together, saved by `onsave`. Its
	 * foot, the focused control's `data-note` on the left and Save on the right, rises on kit's
	 * reveal while a control has focus, holds a change or a problem, and once saved stays until the
	 * pointer leaves. A press elsewhere, as on a copy button, raises nothing. A `problem` takes the
	 * note's place in critical words, the card ruled round in critical, until it is put right.
	 */
	import * as stylex from '@stylexjs/stylex';
	import type { Snippet } from 'svelte';
	import { tick, untrack } from 'svelte';
	import { TURN, retell, reveal } from '@canmi/kit/motion';
	import { duration, fontSize } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import Button from '../../controls/src/button.svelte';
	import { Held } from '../../controls/src/held.svelte.js';
	import { look } from './look.js';

	let {
		title,
		beside,
		lead,
		changed,
		ready,
		problem,
		confirm,
		submit = 'Save',
		danger = false,
		caution = false,
		standing = false,
		note: given = '',
		onsave,
		oncancel,
		cancel = 'Cancel',
		action,
		aside,
		face,
		end,
		children,
	}: {
		title: string;
		/** What stands just after the title, as an info mark saying more on pointing. */
		beside?: Snippet;
		/** What is said under the title, words or, as a preview's address, something to press. */
		lead?: string | Snippet;
		/** Whether a field holds something other than what is saved. */
		changed: boolean;
		/**
		 * Whether what is held may be saved, changed, passing its schema and this person's to change.
		 * Save stands still otherwise, the input's rule saying why.
		 */
		ready: boolean;
		/** What is wrong with what is held, read out as it appears. */
		problem?: string;
		/**
		 * What saving costs, where it is grave enough to ask twice: the first press of Save puts this
		 * in the foot on a warning ground and turns Save to Confirm, and the second sends the form.
		 * `true` asks twice as well, the foot keeping its words and the button alone turning.
		 */
		confirm?: string | true;
		/** What the button says, Save unless the card does something else; none for a card of links. */
		submit?: string | false;
		/** An action that cannot be undone, ruled in critical, its foot filled and its button solid. */
		danger?: boolean;
		/**
		 * An action that undoes what was kept but harms nothing, ruled and filled in warning as a
		 * danger card is in critical, its button solid in warning.
		 */
		caution?: boolean;
		/** A foot standing open always, for a card with nothing to type into. */
		standing?: boolean;
		/** The foot's line before any control gives its own, as a standing card's. */
		note?: string;
		/**
		 * Keeps what is held, by a command or in the browser; `false`, or a promise of it, where it was
		 * refused, the foot then kept as it stands.
		 */
		onsave?: () => boolean | void | Promise<boolean | void>;
		/**
		 * Puts away what is under way by a quiet Cancel, pressable always and never colored by what is
		 * held, before the button, or alone where the card sends by itself and has none.
		 */
		oncancel?: () => void;
		/** What that quiet button says, Cancel unless it declines an offer, as No thanks. */
		cancel?: string;
		/** What stands after Cancel in a card with no button, as a way to report a problem. */
		action?: Snippet;
		/** What stands where the note would while there is no problem, as a way on in words. */
		aside?: Snippet;
		/** A picture standing before the title and lead, as a preview of what the card makes. */
		face?: Snippet;
		/** What stands after the title and its lead, taking the head's room left. */
		end?: Snippet;
		children?: Snippet;
	} = $props();

	/** The rule a grave card is drawn in, critical at a strong rank over the ground, opaque. */
	const REFUSING_RULE =
		'color-mix(in oklab, var(--status-critical) var(--mix-strong), var(--background-base))';
	/** The rule a card asking before a grave save is drawn in, warning at the same rank. */
	const WARNING_RULE =
		'color-mix(in oklab, var(--status-warning) var(--mix-strong), var(--background-base))';

	const id = $props.id();
	/** A foot's buttons keep the squircle where the button's words run long, twelve characters on. */
	const shape = $derived(typeof submit === 'string' && submit.length >= 12 ? 'squircle' : true);
	let card: HTMLFormElement | undefined = $state();
	let shelf: HTMLElement | undefined = $state();
	let foot: HTMLElement | undefined = $state();
	let focused = $state(false);
	/** The rule of the input last typed into, which the foot keeps while it holds a change. */
	let note = $state(untrack(() => given));
	// The card's own note follows it as it changes, as a choice's words follow the choice.
	$effect(() => {
		const next = given;
		untrack(() => (note = next));
	});

	let mask: HTMLElement | undefined = $state();
	let measure: HTMLElement | undefined = $state();
	let coming: HTMLElement | undefined = $state();
	let going: HTMLElement | undefined = $state();
	/** Whether Save was pressed once and waits for Confirm. */
	let asking = $state(false);
	const warning = $derived(asking && confirm !== undefined && problem === undefined);
	/** A cautious card asking twice turns critical for the moment, as a danger card stands. */
	const grave = $derived(danger || (caution && warning));

	/** A line in the foot, the words and what they are, which colors them. */
	type Line = { words: string; tone: 'note' | 'warning' | 'problem' };
	const lineOf = (): Line =>
		problem !== undefined
			? { words: problem, tone: 'problem' }
			: warning && typeof confirm === 'string'
				? { words: confirm, tone: 'warning' }
				: { words: note, tone: 'note' };
	/** The line the foot shows, and the one it is handing over from while the turn runs. */
	let said: Line = $state(untrack(lineOf));
	let gone: Line | undefined = $state();
	// As plain flags, which StyleX's compiler reads where a property of a line would trip it.
	const goneRefusing = $derived(gone?.tone === 'problem');
	const goneWarning = $derived(gone?.tone === 'warning');
	const saidRefusing = $derived(said.tone === 'problem');
	const saidWarning = $derived(said.tone === 'warning');
	let reach = () => {};

	/** Whether focus moving to `next` stays with the input, in its own box or the foot. */
	const staying = (next: EventTarget | null) =>
		next instanceof Element &&
		(next.closest('[data-note]') || foot?.contains(next) || next.closest('[data-field]')) &&
		card?.contains(next);
	let hovered = $state(false);
	/** Saved while the pointer was on the card, the foot kept until it leaves. */
	let held = $state(false);
	/** A save under way, the card standing as it is and taking no other until it is confirmed. */
	const saving = new Held();

	/** Whether the foot has anything to show beside the card's state, a button, words or a way on. */
	const footed = $derived(
		submit !== false || oncancel !== undefined || action !== undefined || note !== '',
	);
	// Focus and a save just done keep the foot open only while it has something left to show.
	const open = $derived(
		standing || changed || problem !== undefined || ((focused || held) && footed),
	);

	/** Whether the foot stands open while nothing moves, as the server draws it, a problem shown. */
	let rest = $state(untrack(() => standing || problem !== undefined));
	let shown = untrack(() => standing || problem !== undefined);
	let stop = () => {};

	// The words change while the width does, the old line fading as the new one comes in its place,
	// and the colors take the same time, set before they change.
	// A closing foot keeps the line it had, so it never empties before it is gone.
	$effect.pre(() => {
		const next = lineOf();
		const showing = open;
		untrack(() => {
			if (!showing || (next.words === said.words && next.tone === said.tone)) return;
			reach();
			if (!mask || !measure || !card || !rest) {
				gone = undefined;
				said = next;
				return;
			}
			measure.textContent = next.words;
			const from = mask.getBoundingClientRect().width;
			const to = measure.scrollWidth;
			const seconds = to >= from ? TURN.open : TURN.close;
			card.style.setProperty('--turn-duration', `${seconds}s`);
			gone = said;
			said = next;
			void tick().then(() => {
				if (!mask || !coming) return;
				reach = retell(mask, going, coming, from, to, seconds, () => (gone = undefined));
			});
		});
	});

	/** Raises the foot or lowers it along the reveal. */
	function slide(to: boolean) {
		if (!shelf || !foot || to === shown) return;
		stop();
		shown = to;
		const start = shelf.getBoundingClientRect().height;
		const end = to ? foot.offsetHeight : 0;
		stop = reveal(
			(progress) => {
				if (shelf) shelf.style.height = `${Math.max(0, start + (end - start) * progress)}px`;
			},
			() => {
				rest = to;
				if (shelf) shelf.style.height = '';
			},
		);
	}

	$effect(() => {
		const to = open;
		untrack(() => slide(to));
	});

	$effect(() => () => stop());

	const styles = stylex.create({
		/** Its rule eased as it turns to say a state, its ground and words as ./look.ts has them. */
		card: { transitionProperty: 'border-color', transitionDuration: duration.base },
		/** Beside a 40px face, each of the two lines 20px, so together they stand as tall as it. */
		paired: { lineHeight: '1.25rem' },
		/** The room the foot rises in, on the foot's ground. */
		shelf: {
			height: { default: 0, ':is([data-open=true])': 'auto' },
			backgroundColor: 'var(--background-base)',
			transitionProperty: 'background-color, box-shadow',
			transitionDuration: 'var(--turn-duration)',
			transitionTimingFunction: 'var(--turn-ease)',
		},
		foot: {
			borderTopColor: 'var(--border-default)',
			transitionProperty: 'border-color',
			transitionDuration: 'var(--turn-duration)',
			transitionTimingFunction: 'var(--turn-ease)',
		},
		/** Its own rule standing in for the line above it. */
		/** A danger card's foot parted from its body by a critical rule. */
		parted: { borderTopColor: REFUSING_RULE },
		/** A foot asking before a grave save, parted by a warning rule. */
		cautioned: { borderTopColor: WARNING_RULE },
		/** Where a line's width is found before it is shown, laid out and never seen. */
		measure: { maxWidth: 'none' },
		/** The room the line stands in, turned to each line's width, the going and coming stacked. */
		note: {
			gridArea: '1 / 1',
			maxWidth: '100%',
			color: 'var(--foreground-muted)',
			fontSize: fontSize.label,
		},
		problem: { color: 'var(--status-critical)' },
		/** The foot of a card whose action cannot be undone, filled in critical at the default rank. */
		dangerous: {
			backgroundColor:
				'color-mix(in oklab, var(--status-critical) var(--mix-default), var(--background-base))',
		},
		/** A card whose action cannot be undone, ruled round in critical, its body as any other's. */
		outlined: { borderColor: REFUSING_RULE },
		/** A card refusing what it holds, ruled round in critical, its foot on its own ground. */
		refused: { borderColor: 'var(--status-critical)' },
		/**
		 * A card whose foot stands open, ruled round at the strong border rank in the light theme
		 * alone, where the base barely parts from the surface; the dark's step is plain enough.
		 */
		engaged: {
			borderColor: {
				default: 'var(--border-default)',
				':is([data-theme=light] *)': 'var(--border-strong)',
			},
		},
		/** That card's foot parted at the same rank, in the light theme alone. */
		joined: {
			borderTopColor: {
				default: 'var(--border-default)',
				':is([data-theme=light] *)': 'var(--border-strong)',
			},
		},
		/** A card asking before a grave save, ruled in warning as a refusing one is in critical. */
		heeded: { borderColor: WARNING_RULE },
		/** The foot asking before a grave save, filled in warning at the default rank. */
		warned: {
			backgroundColor:
				'color-mix(in oklab, var(--status-warning) var(--mix-default), var(--background-base))',
		},
		warning: { color: 'var(--status-warning)' },
	});
</script>

<form
	bind:this={card}
	method="POST"
	aria-labelledby={id}
	onfocusin={(event) => {
		const holder = (event.target as Element).closest<HTMLElement>('[data-note]');
		if (!holder) return;
		focused = true;
		note = holder.dataset.note ?? '';
	}}
	oninput={(event) => {
		// Anything typed after Save was pressed once asks again.
		asking = false;
		// A note may follow what is typed, as the address a label makes.
		const holder = (event.target as Element).closest<HTMLElement>('[data-note]');
		if (holder) void tick().then(() => (note = holder.dataset.note ?? ''));
	}}
	onfocusout={(event) => {
		if (staying(event.relatedTarget)) return;
		focused = false;
		asking = false;
	}}
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => {
		hovered = false;
		held = false;
	}}
	onsubmit={async (event) => {
		event.preventDefault();
		if (saving.holding) return;
		const saved = await saving.hold(Promise.resolve(onsave?.()));
		asking = false;
		if (saved !== false) held = hovered;
	}}
	style:--turn-duration="{TURN.open}s"
	style:--turn-ease={TURN.css}
	style:--outer-radius="var(--radius-card)"
	data-card
	{...framed(
		'flex flex-col overflow-hidden rounded-card border',
		look.ground,
		styles.card,
		open && styles.engaged,
		grave && styles.outlined,
		problem !== undefined && !grave && styles.refused,
		(warning || caution) && !grave && problem === undefined && styles.heeded,
	)}
>
	<div class="flex flex-col gap-5 p-6">
		<header class="flex items-center gap-3">
			{@render face?.()}
			<div class={['flex min-w-0 flex-col', !end && 'grow', face ? 'gap-0' : 'gap-1']}>
				{#if beside}
					<div class="flex min-w-0 items-center gap-1.5">
						<h2
							{id}
							{...face ? framed('truncate', look.title, styles.paired) : stylex.attrs(look.title)}
						>
							{title}
						</h2>
						{@render beside()}
					</div>
				{:else}
					<h2
						{id}
						{...face ? framed('truncate', look.title, styles.paired) : stylex.attrs(look.title)}
					>
						{title}
					</h2>
				{/if}
				<!-- Something to press in the lead gets room for its wash, its words unmoved. -->
				{#if lead}<p
						{...face
							? framed(
									typeof lead === 'string' ? 'truncate' : '-mx-1.5 truncate px-1.5',
									look.lead,
									styles.paired,
								)
							: stylex.attrs(look.lead)}
					>
						{#if typeof lead === 'string'}{lead}{:else}{@render lead()}{/if}
					</p>{/if}
			</div>
			{@render end?.()}
		</header>
		{@render children?.()}
	</div>
	<div
		bind:this={shelf}
		data-open={rest}
		{...framed(
			'flex flex-col justify-end overflow-hidden',
			styles.shelf,
			(warning || caution) && !grave && styles.warned,
			grave && styles.dangerous,
		)}
	>
		<!-- Save stands as far from the end as from top and bottom, its corner the card's less it. -->
		<footer
			bind:this={foot}
			style:--inset="0.625rem"
			{...framed(
				'relative flex min-h-13 shrink-0 items-center justify-between gap-3 border-t py-2.5 ps-6 pe-2.5',
				styles.foot,
				open && styles.joined,
				grave && styles.parted,
				(warning || caution) && !grave && styles.cautioned,
			)}
		>
			{#if aside && problem === undefined}
				<!-- Made again whole as the snippet changes, since a swap in place left its old line. -->
				<div class="contents">
					{#key aside}{@render aside()}{/key}
				</div>
			{:else}
				<span bind:this={mask} class="grid min-w-0 overflow-hidden">
					{#if gone}
						<span
							bind:this={going}
							aria-hidden="true"
							{...framed(
								'm-0 w-max overflow-hidden text-ellipsis whitespace-nowrap',
								styles.note,
								goneRefusing && styles.problem,
								goneWarning && (grave ? styles.problem : styles.warning),
							)}
						>
							{gone.words}
						</span>
					{/if}
					<p
						bind:this={coming}
						id="{id}-problem"
						aria-live="polite"
						{...framed(
							'm-0 w-max overflow-hidden text-ellipsis whitespace-nowrap',
							styles.note,
							saidRefusing && styles.problem,
							saidWarning && (grave ? styles.problem : styles.warning),
						)}
					>
						{said.words}
					</p>
				</span>
			{/if}
			<span
				bind:this={measure}
				aria-hidden="true"
				{...framed(
					'pointer-events-none invisible absolute m-0 w-max overflow-hidden text-ellipsis whitespace-nowrap',
					styles.note,
					styles.measure,
				)}
			></span>
			{#if submit !== false}<span class="flex shrink-0 items-center gap-2">
					{#if oncancel}<Button
							type="button"
							variant="quiet"
							size="small"
							nested={shape}
							onclick={oncancel}
						>
							{cancel}
						</Button>{/if}<Button
						type="submit"
						aria-busy={saving.holding || undefined}
						variant={grave ? 'danger' : warning || caution ? 'warning' : 'primary'}
						size="small"
						nested={shape}
						disabled={!ready}
						onclick={(event: MouseEvent) => {
							if (confirm === undefined || asking) return;
							event.preventDefault();
							asking = true;
						}}
					>
						{warning ? 'Confirm' : submit}
					</Button>
				</span>{:else if oncancel || action}<span class="flex shrink-0 items-center gap-2">
					{#if oncancel}<Button
							type="button"
							variant="quiet"
							size="small"
							nested={shape}
							onclick={oncancel}
						>
							{cancel}
						</Button>{/if}{#if action}{@render action()}{/if}
				</span>{/if}
		</footer>
	</div>
</form>
