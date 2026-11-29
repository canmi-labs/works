/**
 * A move between two pages of the same host carried by their cards as a container transform: each
 * card of the page left shares a name with the new page's card of its place, and the browser's view
 * transition moves the outline on the author's spring, its contents crossing with a blur, while a
 * word or a mark standing the same on both pages slides whole and sharp. Only matched cards and
 * pieces move, the rest standing at once or gone in the first frame, the whole timed by how far the
 * outlines travel. ./move.css, and spec/design/layouts.md, "A move between pages carries its
 * cards".
 */
import { stilled } from '@canmi/kit/motion';

/** Which of the move's parts run, the reader's switches as the app keeps them. */
export interface Moves {
	/** Whether a move between pages is carried by their cards at all. */
	cards: boolean;
	/** Whether the words and marks standing the same on both pages slide between them. */
	pieces: boolean;
}

/** What a page marks as a card, `data-card`, its outer frame alone. */
const CARD = '[data-card]';
/** What the root is marked for the one transition, so no other view transition takes its look. */
const MOVING = 'page-move';
/** How many pieces one move carries at most, those seen first, so a long list stays light. */
const PIECES = 120;

/**
 * The spring the outlines move on, the author's own of a card changing state, stiffness 280 and
 * damping 32 on a mass of one: near critical, half way at about 100ms, with no overshoot to see.
 */
const SPRING = { stiffness: 280, damping: 32 };

/** `SPRING` as CSS draws it, a `linear()` curve of its points and how long it takes to settle. */
function springCurve({ stiffness, damping }: typeof SPRING): { ease: string; seconds: number } {
	const natural = Math.sqrt(stiffness);
	const ratio = damping / (2 * natural);
	const damped = natural * Math.sqrt(1 - ratio * ratio);
	const settles = Math.log(1000) / (ratio * natural);
	const at = (seconds: number) =>
		1 -
		Math.exp(-ratio * natural * seconds) *
			(Math.cos(damped * seconds) + ((ratio * natural) / damped) * Math.sin(damped * seconds));
	const POINTS = 24;
	const points = Array.from({ length: POINTS }, (_, step) => at((settles * step) / POINTS));
	return {
		ease: `linear(${[...points, 1].map((one) => one.toFixed(4)).join(', ')})`,
		seconds: settles,
	};
}

const CURVE = springCurve(SPRING);

/**
 * How long a move takes by how far its outlines travel, the farthest edge of any card moved: the
 * spring's own settling at `REACH` pixels and past it, down to `LEAST` of that for outlines that
 * stand still, along a square root, as a short way is felt shorter than it measures. Every part of
 * the move keeps its share of the whole, only the whole running faster.
 */
const REACH = 400;
const LEAST = 0.4;
function timeFor(travel: number): number {
	const most = CURVE.seconds * 1000;
	return Math.round(most * (LEAST + (1 - LEAST) * Math.sqrt(Math.min(1, travel / REACH))));
}

/** The farthest any edge of a card moves, from its old box to its new, among the cards matched. */
function travelOf(from: readonly DOMRect[], to: readonly DOMRect[]): number {
	let farthest = 0;
	to.forEach((box, at) => {
		const was = from[at];
		if (!was) return;
		for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
			farthest = Math.max(farthest, Math.abs(box[edge] - was[edge]));
		}
	});
	return farthest;
}

/** What the transition sets on the root while it runs, the curve and how long it takes. */
const SET = ['--page-move-ease', '--page-move-duration'] as const;

/** A card's frame as it is drawn: its ground, its rule and the rule's width, radius and corner. */
interface Frame {
	ground: string;
	rule: string;
	width: string;
	radius: string;
	corner: string;
}

const frameOf = (card: HTMLElement): Frame => {
	const drawn = getComputedStyle(card);
	return {
		ground: drawn.backgroundColor,
		rule: drawn.borderTopColor,
		width: drawn.borderTopStyle === 'none' ? '0px' : drawn.borderTopWidth,
		radius: drawn.borderTopLeftRadius,
		corner: drawn.getPropertyValue('corner-shape') || 'round',
	};
};

/** What moves over the whole move on its curve. */
const MOVED = 'var(--page-move-duration) var(--page-move-ease) both';

/** `frame` as declarations of an outline. */
const drawnAs = (frame: Frame) =>
	`background-color:${frame.ground};border-color:${frame.rule};border-width:${frame.width};` +
	`border-radius:${frame.radius};corner-shape:${frame.corner}`;

/**
 * The outline of the card named `name` easing from the old card's frame to the new card's over the
 * whole move on its curve, drawn on its image pair, which fills the moving box, cuts what it holds
 * and bears no motion of the browser's own.
 */
const outline = (name: string, was: Frame, now: Frame) =>
	`@keyframes ${name}-frame{from{${drawnAs(was)}}to{${drawnAs(now)}}}` +
	`::view-transition-image-pair(${name}){box-sizing:border-box;overflow:clip;border-style:solid;` +
	`${drawnAs(now)};animation:${name}-frame ${MOVED}}`;

/** How each side of a card's contents crosses, its share of the move, as ./move.css names it. */
const SHARE = (part: number) => `calc(var(--page-move-duration) * ${part})`;
const CROSS = {
	old: `page-move-out ${SHARE(0.42)} ease-in both`,
	new: `page-move-in ${SHARE(0.51)} ease-out ${SHARE(0.09)} both`,
};

/**
 * A card snapshot of `side` at its own size from its top left, laid where its card's rule stood
 * with the rule cut away, so the moving outline is the one frame seen, crossing with a blur.
 */
const laid = (side: 'old' | 'new', name: string, { width, radius }: Frame) =>
	`::view-transition-${side}(${name}){inline-size:auto;block-size:auto;mix-blend-mode:normal;` +
	`margin:calc(-1 * ${width});clip-path:inset(${width} round calc(${radius} - ${width}));` +
	`animation:${CROSS[side]}}`;

/** The cards standing in `main`, none inside another, in the order they are read. */
function cardsIn(main: HTMLElement): HTMLElement[] {
	return [...main.querySelectorAll<HTMLElement>(CARD)].filter(
		(card) => !card.parentElement?.closest(CARD),
	);
}

/** The name a card of `at` takes for the transition, and a piece of `at`. */
const nameOf = (at: number) => `page-card-${at}`;
const pieceName = (at: number) => `page-piece-${at}`;

/** Names each of `nodes` by `name` for the transition, or takes the names away. */
function named(nodes: readonly Element[], name: (at: number) => string, on = true) {
	nodes.forEach((node, at) => {
		(node as HTMLElement | SVGElement).style.viewTransitionName = on ? name(at) : '';
	});
}

/** A word or a mark inside a card, keyed by what it draws, the card it stands in and its box. */
interface Piece {
	node: Element;
	key: string;
	card: number;
	box: DOMRect;
}

/**
 * What `node` draws as one piece, none where it is no piece: a mark by its drawing and size, its
 * own ids aside, and a word by its text, size and weight, holding no element of its own.
 */
function keyOf(node: Element): string | undefined {
	if (node instanceof SVGSVGElement) {
		const box = node.getBoundingClientRect();
		const drawing = node.outerHTML
			.replace(/\s(?:id|href)="[^"]*"/g, '')
			.replace(/url\(#[^)]*\)/g, '')
			.replace(/\s+/g, ' ');
		return `mark ${Math.round(box.width)}x${Math.round(box.height)} ${drawing}`;
	}
	if (node.closest('svg') || node.children.length > 0) return undefined;
	const text = node.textContent?.trim();
	if (!text) return undefined;
	const drawn = getComputedStyle(node);
	return `words ${drawn.fontSize} ${drawn.fontWeight} ${text}`;
}

/**
 * The pieces seen in `cards`, in the order they are read, `PIECES` at most: each drawn in one box,
 * as a piece broken over two lines cannot be carried whole.
 */
function piecesIn(cards: readonly HTMLElement[]): Piece[] {
	const pieces: Piece[] = [];
	cards.forEach((card, at) => {
		for (const node of card.querySelectorAll('*')) {
			if (pieces.length >= PIECES) return;
			const key = keyOf(node);
			if (key === undefined || node.getClientRects().length !== 1) continue;
			const box = node.getBoundingClientRect();
			const seen = box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
			if (seen) pieces.push({ node, key, card: at, box });
		}
	});
	return pieces;
}

/**
 * Pairs each new piece with an old one drawing the same, the first unpaired of its kind in the
 * order read, so a piece standing more often on one page than the other pairs as often as the
 * fewer; answers the old piece's place each new piece pairs with, none where it pairs with none.
 */
function paired(old: readonly Piece[], now: readonly Piece[]): (number | undefined)[] {
	const waiting = new Map<string, number[]>();
	old.forEach((piece, at) => waiting.set(piece.key, [...(waiting.get(piece.key) ?? []), at]));
	return now.map((piece) => waiting.get(piece.key)?.shift());
}

/** A new piece carried from where its pair stood, by the name it takes, and that old box. */
interface Carried {
	name: string;
	from: DOMRect;
}

/**
 * A new piece sliding whole from its pair's old box to its own on the move's curve, sharp all the
 * way, as the same piece in the old card's snapshot goes soft beneath it.
 */
const slid = ({ name, from }: Carried) =>
	`@keyframes ${name}{from{transform:translate(${from.left}px,${from.top}px)}}` +
	`::view-transition-group(${name}){animation:${name} ${MOVED}}` +
	`::view-transition-new(${name}){animation:none}`;

/**
 * The rules of one move, set before it draws: each matched card's outline easing from the old
 * card's frame to the new card's, its two snapshots each laid as its card drew it, each carried
 * piece sliding from its pair's old box, and the old cards past the new ones hidden from the first
 * frame. Answers the sheet, to take away once moved.
 */
function framed(
	was: readonly Frame[],
	now: readonly Frame[],
	carried: readonly Carried[],
): HTMLStyleElement {
	const style = document.createElement('style');
	const rules = now.flatMap((frame, at) => {
		const name = nameOf(at);
		const old = was[at]!;
		return [outline(name, old, frame), laid('old', name, old), laid('new', name, frame)];
	});
	rules.push(...carried.map(slid));
	const gone = was
		.slice(now.length)
		.map((_, at) => `::view-transition-group(${nameOf(now.length + at)})`);
	if (gone.length > 0) rules.push(`${gone.join(',')}{display:none}`);
	style.textContent = rules.join('\n');
	document.head.appendChild(style);
	return style;
}

/**
 * Carries the move under way from the cards standing in `main` now onto the page's once it has
 * come, `came` resolving as it has and `stands` saying whether its page is one to carry, `moves`
 * which parts run; answers what the move waits on before the page changes, none where nothing would
 * be carried, as a first load, less motion asked, no view transition or a page with no card.
 */
export function carry(
	main: HTMLElement,
	came: Promise<void>,
	stands: () => boolean,
	moves: Moves,
): Promise<void> | undefined {
	if (stilled() || !moves.cards || !document.startViewTransition) return undefined;
	const old = cardsIn(main);
	if (old.length === 0) return undefined;
	named(old, nameOf);
	// The old pieces are only read, left in their cards' snapshots, as unnamed they stay cut by them.
	const pieces = moves.pieces ? piecesIn(old) : [];
	const boxes = old.map((card) => card.getBoundingClientRect());
	const was = old.map(frameOf);
	const root = document.documentElement;
	root.style.setProperty('--page-move-ease', CURVE.ease);
	root.style.setProperty('--page-move-duration', `${timeFor(REACH)}ms`);
	root.classList.add(MOVING);
	let sheet: HTMLStyleElement | undefined;
	let carried: Element[] = [];
	return new Promise((resolve) => {
		const transition = document.startViewTransition(async () => {
			// The old cards are taken; their names freed before the new take them, and the page let go.
			named(old, nameOf, false);
			resolve();
			await came;
			const cards = stands() ? cardsIn(main) : [];
			const matched = cards.slice(0, Math.min(old.length, cards.length));
			named(matched, nameOf);
			const now = pieces.length > 0 ? piecesIn(matched) : [];
			const before = pieces.filter((piece) => piece.card < matched.length);
			const pairs = paired(before, now);
			const moves: Carried[] = [];
			now.forEach((piece, at) => {
				const pair = pairs[at];
				if (pair === undefined) return;
				const name = pieceName(moves.length);
				(piece.node as HTMLElement | SVGElement).style.viewTransitionName = name;
				carried.push(piece.node);
				moves.push({ name, from: before[pair]!.box });
			});
			sheet = framed(was, matched.map(frameOf), moves);
			// The whole timed by how far the matched outlines travel, set before the move draws.
			const travel = travelOf(
				boxes,
				matched.map((card) => card.getBoundingClientRect()),
			);
			root.style.setProperty('--page-move-duration', `${timeFor(travel)}ms`);
		});
		void transition.finished.finally(() => {
			root.classList.remove(MOVING);
			for (const name of SET) root.style.removeProperty(name);
			named(cardsIn(main), nameOf, false);
			for (const node of carried) (node as HTMLElement | SVGElement).style.viewTransitionName = '';
			carried = [];
			sheet?.remove();
		});
	});
}
