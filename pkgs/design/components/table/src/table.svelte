<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** The width a column is shown from, none for every width. */
	export type From = 'md' | 'lg' | 'xl' | '2xl' | '3xl';

	/** One column of a table, its head's words, what each row draws in it, and how it sorts. */
	export interface Column<T> {
		key: string;
		label: string;
		cell: Snippet<[T]>;
		/** Its rows' order, ascending, which a press on its head sorts by. */
		order: (one: T, other: T) => number;
		/** Whether a row holds a value here, one holding none standing last either way. */
		known?: (row: T) => boolean;
		/** Its grid track, as `minmax(8rem, max-content)`, its widest cell setting its width. */
		width: string;
		/** Shown from this width up alone, as a narrower screen keeps what matters most. */
		from?: From;
		/** Its words at the cell's end, as a count or a short state reads best. */
		end?: boolean;
		/** What it draws standing merged with others, an icon saying its words to a rest. */
		glyph?: Snippet<[T]>;
		/** What its head draws in place of its sorting words, as a box choosing every row. */
		head?: Snippet;
		/** What its head draws while rows are chosen, in its own track, as a switch for the chosen. */
		acts?: Snippet<[Stage]>;
	}

	/**
	 * Where a reader's choice stands, given to `acting` and a column's `acts`. `early` holds until
	 * the choice is read back, the head's script marking what was kept; `eased` once a change is
	 * the reader's own and motion is not stilled, so a restored choice is drawn at once.
	 */
	export interface Stage {
		early: boolean;
		eased: boolean;
	}

	/** Rows a reader may choose, a box each in the table's first column, kept as they change. */
	export interface Choice<T> {
		/** Where the choice is kept, `chosen.{key}` in the `reader` record, as the script reads. */
		key: string;
		/** The app's kept list under that name, as `localKept(`chosen.${key}`, [])` gives. */
		kept: { readonly current: readonly string[]; set(next: string[]): void };
		/** Whether a row may be chosen, every row where none is given. */
		can?: (row: T) => boolean;
		/** What a row that may not be chosen draws in its box's place, as a lock. */
		fixed?: Snippet<[T]>;
		/** A row's box's words for assistive technology, `Choose` and its key where none is given. */
		named?: (row: T) => string;
	}

	/**
	 * Columns standing as one below `until`, their glyphs side by side, and each apart from it up,
	 * so a narrower screen keeps them in less room before it leaves any out.
	 */
	export interface Merged<T> {
		key: string;
		label: string;
		/** Its rows' order, ascending, as a column's. */
		order: (one: T, other: T) => number;
		known?: (row: T) => boolean;
		width: string;
		until: From;
		merges: readonly Column<T>[];
	}
</script>

<script lang="ts" generics="T">
	/**
	 * Like things read across and down, one row each, a press on a column's head sorting by it. One
	 * grid of the columns' tracks with every row a subgrid, so a column is as wide as its widest cell
	 * and the room left stands evenly between; a narrower screen leaves columns out by `from`. The
	 * order chosen is kept in the `reader` record, and the head's script orders the rows by their
	 * ranks until it settles. A row opens in place by `opened`, one at once; `choice` chooses rows.
	 * spec/design/components.md, "A list of data is a table".
	 */
	import * as stylex from '@stylexjs/stylex';
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { fade, slide } from 'svelte/transition';
	import ChevronDownIcon from '@tabler/icons-svelte-runes/icons/chevron-down';
	import ChevronUpIcon from '@tabler/icons-svelte-runes/icons/chevron-up';
	import Icon from '../../icon/src/icon.svelte';
	import {
		duration,
		fontSize,
		fontWeight,
		pointer,
		ring,
	} from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { REPEATED } from '../../../styles/src/selecting.js';
	import { localKept } from '@canmi/kit/state/kept';
	import { revealing, stilled } from '@canmi/kit/motion';
	import Pick from './pick.svelte';
	import { goneFromChoice, restoredChoice, wholeChoice } from './choice.js';

	let {
		kept,
		label,
		rows,
		columns,
		key,
		opened,
		open = $bindable(),
		acting,
		choice,
		picked = $bindable(new SvelteSet<string>()),
	}: {
		/** The table's own name in lowercase hyphenated words, its order kept under `sort.{kept}`. */
		kept: string;
		/** What the table holds, for assistive technology. */
		label: string;
		rows: readonly T[];
		columns: readonly (Column<T> | Merged<T>)[];
		/** Each row's own key, as the list keeps it while rows move. */
		key: (row: T) => string;
		/**
		 * What a row opens to under itself on a press, none where its rows open to nothing, given
		 * what shuts it again, as a Cancel does.
		 */
		opened?: Snippet<[T, () => void]>;
		/**
		 * The key of the row open, none while every row is shut; an app keeps it where the server
		 * reads it, as the address, so a reload draws the row open from its first frame.
		 */
		open?: string;
		/**
		 * What the head draws past the count of the rows chosen while any is, in place of the rest
		 * of the head, as what to do with them.
		 */
		acting?: Snippet<[Stage]>;
		/** Rows a reader may choose, none where the table chooses nothing. */
		choice?: Choice<T>;
		/** The keys of the rows chosen, which a page reads for its acts. */
		picked?: SvelteSet<string>;
	} = $props();

	/** Each open panel's body, for a shut to find its row by. */
	const panels: Record<string, HTMLElement> = {};
	const turn = (row: T) => (open = open === key(row) ? undefined : key(row));
	/** Shuts the open row from its panel, the row itself taking the focus back. */
	function shut(row: T, from: Element) {
		const owner = from.closest<HTMLElement>('[data-row]');
		if (open === key(row)) open = undefined;
		owner?.focus();
	}
	/** A press in the row turns it, one in its panel left to what it pressed. */
	const pressed = (event: MouseEvent, row: T) => {
		if (!(event.target as Element).closest('[data-opened]')) turn(row);
	};
	/** Whether a press lands on words, which a reader may mean to select. */
	const onWords = (event: MouseEvent) => {
		const { clientX: x, clientY: y } = event;
		const node =
			document.caretPositionFromPoint?.(x, y)?.offsetNode ??
			document.caretRangeFromPoint?.(x, y)?.startContainer;
		if (node?.nodeType !== Node.TEXT_NODE) return false;
		const range = document.createRange();
		range.selectNodeContents(node);
		return [...range.getClientRects()].some(
			(box) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
		);
	};
	/** Quick presses on a row's empty room turn it, never selecting the words beside them. */
	const pressing = (event: MouseEvent) => {
		if (event.detail < 2 || (event.target as Element).closest('[data-opened]')) return;
		if (!onWords(event)) event.preventDefault();
	};
	const keyed = (event: KeyboardEvent, row: T) => {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' '))
			return;
		event.preventDefault();
		turn(row);
	};

	/** How long a change to the choice fades in, the reader's own alone. */
	const EASED = 150;

	/** The widths a column may stand from, narrowest first, none standing at every one. */
	const WIDTHS: readonly (From | undefined)[] = [undefined, 'md', 'lg', 'xl', '2xl', '3xl'];

	/**
	 * A head and its cells as drawn, a column or a merged one, standing from the width `start`
	 * indexes up to the one `stop` does, a merged one holding its columns' glyphs and keys.
	 */
	interface Drawn {
		key: string;
		label: string;
		order: (one: T, other: T) => number;
		known?: (row: T) => boolean;
		width: string;
		end?: boolean;
		start: number;
		stop: number;
		cell?: Snippet<[T]>;
		head?: Snippet;
		acts?: Snippet<[Stage]>;
		glyphs?: readonly Snippet<[T]>[];
		merges?: readonly string[];
		/** The box column `choice` draws, its head choosing every row. */
		boxes?: boolean;
	}

	/** The column the box column takes, none a page names its own by. */
	const BOXES = 'chosen';
	/** Whether a row may be chosen, every row where the choice says nothing. */
	const can = (row: T) => choice?.can?.(row) ?? true;
	/** The keys of the rows that may be chosen. */
	const choosable = $derived(choice ? rows.filter(can).map(key) : []);
	const choosing = $derived(picked.size > 0);
	/** Where the choice is kept, apart from the object a page passes anew. */
	const chosenName = $derived(choice?.key);
	const keptChoice = $derived(choice?.kept);

	/** The name whose kept choice `picked` stands for, none until the rows are read. */
	let restored: string | undefined = $state();
	/** Whether a change is the reader's own, the restore drawn at once and never eased. */
	let lively = $state(false);
	const stage: Stage = $derived({
		early: chosenName !== undefined && restored !== chosenName,
		eased: lively && !stilled(),
	});
	// A kept choice read back once the rows are, again as its name turns, those gone dropped.
	$effect(() => {
		const name = chosenName;
		const held = keptChoice;
		if (name === undefined || !held || rows.length === 0) return;
		const keys = choosable;
		untrack(() => {
			if (restored === name) return;
			lively = false;
			picked.clear();
			for (const one of restoredChoice(held.current, keys)) picked.add(one);
			restored = name;
			requestAnimationFrame(() => (lively = true));
		});
	});
	// A chosen row gone, or no longer choosable, is no longer chosen.
	$effect(() => {
		const keys = choosable;
		if (restored === undefined) return;
		untrack(() => {
			for (const one of goneFromChoice(picked, keys)) picked.delete(one);
		});
	});
	// Kept as it changes once read back, so one name's choice never writes over another's.
	$effect(() => {
		const keys = [...picked];
		const held = keptChoice;
		if (held && restored !== undefined && restored === chosenName) untrack(() => held.set(keys));
	});
	/** Chooses every row that may be chosen, or none. */
	function pickAll(on: boolean) {
		picked.clear();
		if (on) for (const one of choosable) picked.add(one);
	}
	const pick = (row: T, on: boolean) => (on ? picked.add(key(row)) : picked.delete(key(row)));
	const whole = $derived(wholeChoice(picked.size, choosable.length));

	/** The box column, first, the rows that may not be chosen last and the chosen first. */
	const boxes: Drawn = {
		key: BOXES,
		label: '',
		boxes: true,
		order: (one: T, other: T) =>
			Number(can(one)) - Number(can(other)) ||
			Number(picked.has(key(one))) - Number(picked.has(key(other))),
		width: 'max-content',
		start: 0,
		stop: WIDTHS.length,
	};

	const drawn: readonly Drawn[] = $derived([
		...(choice ? [boxes] : []),
		...columns.flatMap((column): Drawn[] => {
			if (!('merges' in column)) {
				return [{ ...column, start: WIDTHS.indexOf(column.from), stop: WIDTHS.length }];
			}
			const until = WIDTHS.indexOf(column.until);
			return [
				{
					...column,
					start: 0,
					stop: until,
					glyphs: column.merges.map((one) => one.glyph ?? one.cell),
					merges: column.merges.map((one) => one.key),
				},
				...column.merges.map((one) => ({ ...one, start: until, stop: WIDTHS.length })),
			];
		}),
	]);

	/** Where the order chosen is kept, as the head's script reads it, `{column}.{up|down}`. */
	const order = $derived(localKept(`sort.${kept}`, ''));

	// Drawn first in the order given, as the server drew it, then in the one kept once mounted.
	let by: string | undefined = $state();
	let down = $state(true);
	let settled = $state(false);

	onMount(() => {
		const [column, way] = order.current.split('.');
		if (drawn.some((one) => one.key === column) && (way === 'up' || way === 'down')) {
			by = column;
			down = way === 'down';
		}
		settled = true;
	});

	/**
	 * A press steps its column through three: descending, then ascending, then the order given,
	 * where no head says it sorts; a press on another column begins again at descending. The
	 * choice is kept, none kept for the order given.
	 */
	function sortBy(column: Drawn) {
		if (by !== column.key) [by, down] = [column.key, true];
		else if (down) down = false;
		else by = undefined;
		order.set(by === undefined ? '' : `${by}.${down ? 'down' : 'up'}`);
	}

	/**
	 * `rows` by `column`, descending where `down`, those holding no value last either way, and those
	 * holding the same in the order given either way.
	 */
	function sortedBy(column: Drawn, descending: boolean): readonly T[] {
		const held = column.known ?? (() => true);
		const order = descending ? (one: T, other: T) => column.order(other, one) : column.order;
		return [...rows.filter(held).toSorted(order), ...rows.filter((row) => !held(row))];
	}

	/** The rows in the order chosen, as given where none is. */
	const shown = $derived.by(() => {
		const column = drawn.find((one) => one.key === by);
		return column ? sortedBy(column, down) : rows;
	});

	/**
	 * Each row's rank under each column, ascending as `--o-` and descending as `--d-`, which the
	 * head's script orders rows by.
	 */
	const ranks = $derived(
		drawn.flatMap((column) =>
			[false, true].map((descending) => {
				const ranked = new Map(sortedBy(column, descending).map((row, index) => [key(row), index]));
				return [`--${descending ? 'd' : 'o'}-${column.key}`, ranked] as const;
			}),
		),
	);
	const rankStyle = (row: T) =>
		ranks.map(([name, ranked]) => `${name}:${ranked.get(key(row)) ?? 0}`).join(';');

	/** The grid's tracks at each width, of the columns standing there. */
	const tracks = $derived(
		WIDTHS.map((_, at) =>
			drawn
				.filter((column) => column.start <= at && at < column.stop)
				.map((column) => column.width)
				.join(' '),
		),
	);

	/** Whether the rows stand in `column`'s order, or a merged one's in one of its columns'. */
	const sorting = (column: Drawn) =>
		by !== undefined && (by === column.key || (column.merges?.includes(by) ?? false));

	/** The frame a column's cell takes, its display left to a style where it stands at some. */
	const placed = (column: Drawn) =>
		`${column.start === 0 && column.stop === WIDTHS.length ? 'flex' : ''} ${column.end ? 'justify-end' : ''}`;

	const styles = stylex.create({
		frame: {
			borderColor: 'var(--border-default)',
			backgroundColor: 'var(--background-surface)',
		},
		/**
		 * The table's tracks by the width shown, as its own variables give them, every row a subgrid
		 * of them, so a column is as wide as its widest cell and the room left stands evenly between.
		 */
		grid: {
			gridTemplateColumns: {
				default: 'var(--tracks)',
				'@media (min-width: 48rem)': 'var(--tracks-md)',
				'@media (min-width: 64rem)': 'var(--tracks-lg)',
				'@media (min-width: 80rem)': 'var(--tracks-xl)',
				'@media (min-width: 96rem)': 'var(--tracks-2xl)',
				'@media (min-width: 112rem)': 'var(--tracks-3xl)',
			},
		},
		head: {
			color: 'var(--foreground-muted)',
			fontSize: fontSize.label,
			fontWeight: fontWeight.medium,
		},
		/** The head the rows are sorted by, in the stronger ink. */
		sorting: { color: 'var(--foreground-strong)' },
		/** The same, by the order kept, as the head's script marks it until the table settles. */
		kept: { color: 'var(--sorted) var(--foreground-strong)' },
		/** A chevron drawn by the order kept until then, shown where its way is marked. */
		keptWay: { display: 'var(--shown, none)' as 'none' },
		/** The heads `acting` stands over, unseen while it does. */
		covered: { visibility: 'hidden' },
		/** The same, by the rows kept chosen, as the head's script marks them until then. */
		keptCovered: { visibility: 'var(--covered, visible)' as 'visible' },
		/** The head drawn over the others, both its lines named as a positioned item's must be. */
		acting: { gridRow: '1 / 2' },
		/** A column's own acts over its words, inset as its head is, seen while `acting` stands. */
		acts: { paddingInline: 'inherit', visibility: 'visible' },
		/** The same, by the rows kept chosen, as the head's script marks them until then. */
		keptActs: { visibility: 'var(--acts, hidden)' as 'hidden' },
		shown: { display: 'flex' },
		/** The count of the rows chosen, at the acting head's start. */
		count: { color: 'var(--foreground-default)' },
		/** The count of rows kept chosen, as the head's script writes it, standing for the table's. */
		keptCount: { '::before': { content: 'var(--chosen-count)' } },
		keptDigits: { display: 'var(--chosen-digits, inline)' as 'inline' },
		sorter: {
			color: {
				default: 'inherit',
				':hover': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active': 'var(--foreground-strong)',
			},
			transitionProperty: 'color',
			transitionDuration: duration.base,
		},
		/** A row ruled above, the head's own rule the first's, its ground drawn under its cells. */
		row: { borderTopColor: 'var(--border-subtle)', isolation: 'isolate' },
		cell: { color: 'var(--foreground-muted)', fontSize: fontSize.body },
		/**
		 * A row's head ground, one piece across its cells and the room between them, so the room stays
		 * no cell's and a press there selects nothing. Washed while the pointer is on the head alone.
		 */
		ground: {
			gridColumn: '1 / -1',
			// Both lines named, as a positioned item's auto line is the row's own edge, the panel's too.
			gridRow: '1 / 2',
			zIndex: -1,
			backgroundColor: {
				default: 'transparent',
				':is([data-row]:hover:not(:has(> [data-opened]:hover)) > *)': {
					default: null,
					[pointer.fine]: 'var(--interaction-subtle)',
				},
				':is([data-row]:active:not(:has(> [data-opened]:active)) > *)': 'var(--interaction-subtle)',
			},
			transitionProperty: 'background-color',
			transitionDuration: duration.base,
		},
		/** A row that opens, its head washed while it stands open. */
		opens: {
			cursor: 'pointer',
			outline: {
				default: 'none',
				':focus-visible': `${ring.bold} solid var(--interaction-focus)`,
			},
			outlineOffset: `calc(-1 * ${ring.bold})`,
		},
		/** An open row's head on its panel's ground, a hover laid over it as on any row. */
		openGround: {
			backgroundColor: {
				default: 'var(--background-opened)',
				':is([data-row]:hover:not(:has(> [data-opened]:hover)) > *)': {
					default: null,
					[pointer.fine]: 'var(--background-opened)',
				},
				':is([data-row]:active:not(:has(> [data-opened]:active)) > *)': 'var(--background-opened)',
			},
			backgroundImage: {
				default: 'none',
				':is([data-row]:hover:not(:has(> [data-opened]:hover)) > *)': {
					default: null,
					[pointer.fine]: 'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
				},
				':is([data-row]:active:not(:has(> [data-opened]:active)) > *)':
					'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
			},
		},
		/**
		 * The panel under an open row, on the ground its row stands on. Sunk below the page in the
		 * light, its fields stand on the card's white; raised in the dark, they are a wash on it.
		 */
		panel: {
			backgroundColor: 'var(--background-opened)',
			'--field-ground': {
				default: 'var(--background-surface)',
				':is([data-theme=dark] *)': 'var(--interaction-subtle)',
			},
			// A hover darkens the white a step as a wash would, rather than turning it the page's grey.
			'--field-hover': {
				default:
					'color-mix(in srgb, var(--background-surface), oklch(0 0 0) calc(var(--interaction-step-1) * 100%))',
				':is([data-theme=dark] *)': 'var(--interaction-strong)',
			},
			borderTopColor: 'var(--border-subtle)',
			cursor: 'auto',
		},
		// Held, as the frame opens one breakpoint and a column is shown from any of four.
		md: { display: { default: 'none', '@media (min-width: 48rem)': 'flex' } },
		lg: { display: { default: 'none', '@media (min-width: 64rem)': 'flex' } },
		xl: { display: { default: 'none', '@media (min-width: 80rem)': 'flex' } },
		'2xl': { display: { default: 'none', '@media (min-width: 96rem)': 'flex' } },
		'3xl': { display: { default: 'none', '@media (min-width: 112rem)': 'flex' } },
		untilMd: { display: { default: 'flex', '@media (min-width: 48rem)': 'none' } },
		untilLg: { display: { default: 'flex', '@media (min-width: 64rem)': 'none' } },
		untilXl: { display: { default: 'flex', '@media (min-width: 80rem)': 'none' } },
		until2xl: { display: { default: 'flex', '@media (min-width: 96rem)': 'none' } },
		until3xl: { display: { default: 'flex', '@media (min-width: 112rem)': 'none' } },
	});

	/** The style a column stands by, from a width up, or below one where merged. */
	const FROM = [undefined, styles.md, styles.lg, styles.xl, styles['2xl'], styles['3xl']];
	const UNTIL = [
		undefined,
		styles.untilMd,
		styles.untilLg,
		styles.untilXl,
		styles.until2xl,
		styles.until3xl,
	];
	const standing = (column: Drawn) =>
		column.stop < WIDTHS.length ? UNTIL[column.stop] : FROM[column.start];
</script>

{#snippet all()}
	{#if choosable.length > 0}
		<Pick
			label="Choose every row"
			checked={whole.checked}
			indeterminate={whole.indeterminate}
			early={stage.early ? 'all' : undefined}
			choosable={choosable.length}
			onchange={pickAll}
		/>
	{/if}
{/snippet}

{#snippet box(row: T)}
	{#if can(row)}
		<Pick
			label={choice?.named?.(row) ?? `Choose ${key(row)}`}
			checked={picked.has(key(row))}
			early={stage.early ? 'row' : undefined}
			onchange={(on) => pick(row, on)}
		/>
	{:else}
		{@render choice?.fixed?.(row)}
	{/if}
{/snippet}

<div data-card {...framed('overflow-x-auto rounded-card border', styles.frame)}>
	<div
		role="table"
		aria-label={label}
		data-table={kept}
		data-chosen={chosenName}
		data-settled={settled || undefined}
		{...framed('grid w-full justify-between', styles.grid)}
		style:--tracks={tracks[0]}
		style:--tracks-md={tracks[1]}
		style:--tracks-lg={tracks[2]}
		style:--tracks-xl={tracks[3]}
		style:--tracks-2xl={tracks[4]}
		style:--tracks-3xl={tracks[5]}
	>
		<div role="rowgroup" class="col-span-full grid grid-cols-subgrid">
			<div role="row" {...framed('relative col-span-full grid grid-cols-subgrid', styles.head)}>
				{#each drawn as column (column.key)}
					{@const covered = choice !== undefined && !column.head && !column.boxes}
					<div
						role="columnheader"
						aria-sort={sorting(column) ? (down ? 'descending' : 'ascending') : undefined}
						data-sorts={[column.key, ...(column.merges ?? [])].join(' ')}
						{...framed(
							`h-10 min-w-0 items-center px-4 font-medium first:ps-5 last:pe-5 ${REPEATED} ${placed(column)} ${column.acts ? 'relative' : ''}`,
							!settled && styles.kept,
							sorting(column) && styles.sorting,
							standing(column),
							covered && choosing && styles.covered,
							covered && !choosing && !settled && styles.keptCovered,
						)}
						style:--covered={covered && !choosing && !settled ? 'var(--acting) hidden' : undefined}
					>
						{#if column.acts && choice && (choosing || !settled)}
							<div
								{...framed(
									'absolute inset-0 flex min-w-0 items-center',
									styles.acts,
									!choosing && styles.keptActs,
								)}
								style:--acts={choosing ? undefined : 'var(--acting) visible'}
							>
								{@render column.acts(stage)}
							</div>
						{/if}
						{#if column.boxes}
							{@render all()}
						{:else if column.head}
							{@render column.head()}
						{:else}<button
								type="button"
								onclick={() => sortBy(column)}
								{...framed('inline-flex min-w-0 cursor-pointer items-center gap-1', styles.sorter)}
							>
								<span class="truncate">{column.label}</span>
								{#if sorting(column)}<Icon
										icon={down ? ChevronDownIcon : ChevronUpIcon}
										size={12}
									/>{:else if !settled}
									<!-- The order kept, drawn by the head's script before the table reads it. -->
									<span {...stylex.attrs(styles.keptWay)} style="--shown: var(--sorted-down) flex">
										<Icon icon={ChevronDownIcon} size={12} />
									</span>
									<span {...stylex.attrs(styles.keptWay)} style="--shown: var(--sorted-up) flex">
										<Icon icon={ChevronUpIcon} size={12} />
									</span>
								{/if}
							</button>{/if}
					</div>
				{/each}
				{#if choice && (choosing || !settled)}
					<!-- Over the heads past those kept, which still size their tracks, held unseen. -->
					<!-- Passing the pointer through but at its own parts, to a column's acts beneath. -->
					<div
						role="columnheader"
						style:grid-column="{drawn.filter((column) => column.head || column.boxes).length + 1} / -1"
						style:--shown={choosing ? undefined : 'var(--acting) flex'}
						{...framed(
							'pointer-events-none absolute inset-0 h-10 min-w-0 items-center gap-3 px-4 last:pe-5 *:pointer-events-auto',
							styles.acting,
							choosing ? styles.shown : styles.keptWay,
						)}
					>
						<!-- The count kept, as the head's script writes it, until the table reads it back. -->
						<span in:fade={{ duration: stage.eased ? EASED : 0 }} {...framed('', styles.count)}>
							<span {...stylex.attrs(stage.early && styles.keptCount)}>
								<span {...stylex.attrs(stage.early && styles.keptDigits)}>{picked.size}</span>
							</span>
							of {choosable.length} selected
						</span>
						{@render acting?.(stage)}
					</div>
				{/if}
			</div>
		</div>
		<div role="rowgroup" class="col-span-full grid grid-cols-subgrid">
			{#each shown as row (key(row))}
				<div
					role="row"
					data-row={key(row)}
					style={rankStyle(row)}
					tabindex={opened ? 0 : undefined}
					aria-expanded={opened ? open === key(row) : undefined}
					onmousedown={opened ? pressing : undefined}
					onclick={opened ? (event) => pressed(event, row) : undefined}
					onkeydown={opened ? (event) => keyed(event, row) : undefined}
					{...framed(
						'relative col-span-full grid grid-cols-subgrid border-t',
						styles.row,
						opened && styles.opens,
					)}
				>
					<!-- A span, so the first cell is still the first div its padding is chosen by. -->
					<span
						aria-hidden="true"
						{...framed('absolute inset-0', styles.ground, open === key(row) && styles.openGround)}
					></span>
					{#each drawn as column (column.key)}
						<div
							role="cell"
							{...framed(
								`h-12 min-w-0 items-center overflow-hidden px-4 whitespace-nowrap first-of-type:ps-5 last:pe-5 ${placed(column)}`,
								styles.cell,
								standing(column),
							)}
						>
							{#if column.boxes}
								{@render box(row)}
							{:else if column.glyphs}
								<span class="flex items-center gap-2">
									{#each column.glyphs as glyph, at (at)}{@render glyph(row)}{/each}
								</span>
							{:else}
								{@render column.cell?.(row)}
							{/if}
						</div>
					{/each}
					{#if opened && open === key(row)}
						<div
							data-opened
							transition:slide={revealing()}
							{...framed('col-span-full overflow-hidden border-t', styles.panel)}
						>
							<div class="px-5 py-4" bind:this={panels[key(row)]}>
								{@render opened(row, () => shut(row, panels[key(row)]))}
							</div>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	</div>
</div>
