/** How a page moves, GSAP and nothing at all for a reader who asks for reduced motion. */
import { gsap } from 'gsap';
import { reducedMotion } from './preference.ts';

/** Whether this reader has asked for less motion, true on the server, which draws no motion. */
export function stilled(): boolean {
	return reducedMotion();
}

/** A menu opening out of what was pressed, a step smaller at its corner `from`, over 120 ms. */
export function unfold(from = 'top left') {
	return (node: HTMLElement): void => {
		if (stilled()) return;
		gsap.fromTo(
			node,
			{ autoAlpha: 0, scale: 0.98, transformOrigin: from },
			{ autoAlpha: 1, scale: 1, duration: 0.12, ease: 'power2.out', clearProps: 'transform' },
		);
	};
}

/**
 * The spring canmi.net's support row opens its pills on, stiffness 420, damping 28 and mass 0.85
 * as Motion has it, solved as an ease over the time it takes to settle, so GSAP runs that curve.
 */
const STIFFNESS = 420;
const DAMPING = 28;
const MASS = 0.85;
const NATURAL = Math.sqrt(STIFFNESS / MASS);
const RATIO = DAMPING / (2 * Math.sqrt(STIFFNESS * MASS));
const DAMPED = NATURAL * Math.sqrt(1 - RATIO * RATIO);
/** Seconds until the spring stands within a thousandth of where it rests. */
export const SPRING_SECONDS = Math.log(1000) / (RATIO * NATURAL);

/** The spring's place at `t`, 0 to 1 of its settling time, overshooting a little as it lands. */
export function springEase(t: number): number {
	const s = t * SPRING_SECONDS;
	const decay = Math.exp(-RATIO * NATURAL * s);
	return 1 - decay * (Math.cos(DAMPED * s) + ((RATIO * NATURAL) / DAMPED) * Math.sin(DAMPED * s));
}

/**
 * Runs `step` with a progress from 0 to 1 along the spring and then `done`, at once for a reader
 * who asked for less motion, and answers how to stop it, as a newer change takes over.
 */
export function spring(step: (progress: number) => void, done = () => {}): () => void {
	return run(SPRING_SECONDS, springEase, step, done);
}

/**
 * Seconds a size takes to open or close. A size moves what stands after it, so it lands without
 * passing where it rests, which the spring does and a reader sees as the page sliding back.
 */
export const REVEAL_SECONDS = 0.26;

/** Fast away and still as it lands, a cubic out, ending exactly at its rest with no tail. */
export function revealEase(t: number): number {
	return 1 - (1 - t) ** 3;
}

/** A height opened or closed by hand, run as `spring` is along the reveal. */
export function reveal(step: (progress: number) => void, done = () => {}): () => void {
	return run(REVEAL_SECONDS, revealEase, step, done);
}

/** A Svelte transition's timing for a size, as `slide` takes it, both ways alike. */
export function revealing(): { duration: number; easing: (t: number) => number } {
	return { duration: stilled() ? 0 : REVEAL_SECONDS * 1000, easing: revealEase };
}

function run(
	seconds: number,
	ease: (t: number) => number,
	step: (progress: number) => void,
	done: () => void,
): () => void {
	if (stilled()) {
		step(1);
		done();
		return () => {};
	}
	const state = { progress: 0 };
	const tween = gsap.to(state, {
		progress: 1,
		duration: seconds,
		ease,
		onUpdate: () => step(state.progress),
		onComplete: () => {
			step(1);
			done();
		},
	});
	return () => tween.kill();
}

/** How stiff the pull of `pursue` is, in radians a second, near its end in a quarter second. */
const PULL = 30;

/**
 * Where a thing at `place` moving at `speed` a second stands `seconds` later and how fast it goes,
 * drawn to `to` by a critically damped spring, the quickest that comes to rest without swinging.
 */
export function drawn(place: number, speed: number, to: number, seconds: number) {
	const away = place - to;
	const push = speed + PULL * away;
	const decay = Math.exp(-PULL * seconds);
	return {
		place: to + (away + push * seconds) * decay,
		speed: (speed - PULL * push * seconds) * decay,
	};
}

/**
 * One value from 0 to 1 that many things are drawn from, so they start, move and end as one. Sent
 * elsewhere midway it turns from where it stands at the speed it had. `step` draws it, and `rest`
 * runs once it stands where it was last sent, at once where less motion is asked.
 */
export function pursue(at: number, step: (value: number) => void, rest = () => {}) {
	let place = at;
	let speed = 0;
	let to = at;
	let moving = false;
	const stop = () => {
		gsap.ticker.remove(tick);
		moving = false;
		speed = 0;
	};
	const land = () => {
		stop();
		place = to;
		rest();
	};
	const tick = (_time: number, elapsed: number) => {
		({ place, speed } = drawn(place, speed, to, Math.min(elapsed / 1000, 0.05)));
		if (Math.abs(place - to) < 0.001 && Math.abs(speed) < 0.05) land();
		else step(Math.min(1, Math.max(0, place)));
	};
	return {
		/** Sends it to `next`, its first frame drawn now so nothing shows the end before it moves. */
		send(next: number): void {
			if (next === to) return;
			to = next;
			if (stilled()) return land();
			step(Math.min(1, Math.max(0, place)));
			if (!moving) gsap.ticker.add(tick);
			moving = true;
		},
		/** Puts it at `next` with no motion. */
		put(next: number): void {
			to = next;
			land();
		},
		stop,
	};
}

/** A label shown by fading in a beat after its room opens, or hidden by fading at once. */
export function fade(node: HTMLElement, shown: boolean): void {
	if (stilled()) {
		gsap.set(node, { opacity: shown ? 1 : 0 });
		return;
	}
	gsap.to(node, {
		opacity: shown ? 1 : 0,
		duration: shown ? 0.14 : 0.12,
		delay: shown ? 0.08 : 0,
		ease: 'power1.out',
		overwrite: true,
	});
}

/**
 * Springs `mask` from the width it stands at to `to` pixels, the width of what it holds, then hands
 * its width back to its style and runs `done`, answering how to stop. The support row's pills open
 * their names this way, and a card's foot follows its line as it grows or shrinks.
 */
export function stretch(mask: HTMLElement, to: number, done = () => {}): () => void {
	const from = mask.getBoundingClientRect().width;
	// The spring may overshoot past a wider end, which shows only room, but never under a narrower
	// one, which would cut off what the mask holds and give it back.
	const least = Math.max(0, Math.min(from, to));
	return spring(
		(progress) => {
			mask.style.width = `${Math.max(least, from + (to - from) * progress)}px`;
		},
		() => {
			done();
			mask.style.width = '';
		},
	);
}

/**
 * Reveals `node` from the height it stands at to its first child's whenever that changes, as a
 * card's foot rises, cut to its room only while it moves so a focus ring stands whole at rest.
 */
export function follow(node: HTMLElement): () => void {
	const inner = node.firstElementChild;
	if (!(inner instanceof HTMLElement)) return () => {};
	let shown = inner.offsetHeight;
	let stop = () => {};
	const observer = new ResizeObserver(() => {
		const to = inner.offsetHeight;
		if (to === shown) return;
		// Laid out anew already, so it moves from the height it stands at mid-way or last showed.
		const from = node.style.height === '' ? shown : parseFloat(node.style.height);
		shown = to;
		stop();
		// Held at the old height before this frame paints, as the observer is told after layout.
		node.style.height = `${from}px`;
		node.style.overflow = 'hidden';
		stop = reveal(
			(progress) => {
				node.style.height = `${Math.max(0, from + (to - from) * progress)}px`;
			},
			() => {
				node.style.height = '';
				node.style.overflow = '';
			},
		);
	});
	observer.observe(inner);
	return () => {
		observer.disconnect();
		stop();
	};
}

/**
 * Reveals `node` on both sides to its first child's size whenever that changes, as a menu turns to
 * another list, the child keeping a size of its own. `node` is held at a size all the while, so
 * what observes the panel around it is told of a change a frame later and never in this one.
 */
export function fit(node: HTMLElement): () => void {
	const inner = node.firstElementChild;
	if (!(inner instanceof HTMLElement)) return () => {};
	const shown = { width: 0, height: 0 };
	let frame = 0;
	let stop = () => {};
	const observer = new ResizeObserver(([entry]) => {
		const box = entry?.borderBoxSize[0];
		if (!box) return;
		const to = { width: box.inlineSize, height: box.blockSize };
		const from = { ...shown };
		const draw = (progress: number) => {
			for (const side of ['width', 'height'] as const) {
				shown[side] = Math.max(0, from[side] + (to[side] - from[side]) * progress);
				node.style[side] = `${shown[side]}px`;
			}
		};
		cancelAnimationFrame(frame);
		stop();
		// The first size is the one it stands at already, so holding it moves nothing.
		if (from.width === 0) return draw(1);
		node.style.overflow = 'hidden';
		frame = requestAnimationFrame(() => {
			stop = reveal(draw, () => (node.style.overflow = ''));
		});
	});
	observer.observe(inner);
	return () => {
		observer.disconnect();
		cancelAnimationFrame(frame);
		stop();
	};
}

/**
 * A part turning to another state, as a card's foot to a refusal: its line handed over by `retell`
 * and its colors by CSS on the same out-of-cubic curve, opening a little slower than it closes.
 */
export const TURN = {
	open: 0.26,
	close: 0.2,
	ease: 'power3.out',
	/** The curve GSAP calls `power3.out`, as CSS writes it, for the colors' transitions. */
	css: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
} as const;

/**
 * Hands one line over to another in the same place over `seconds`, the width carrying it: `mask`
 * goes from `from` to `to` pixels, and the words swap in a quick crossfade, at once where the line
 * grows so the mask opens on the new words, and halfway where it shrinks, once the out curve has
 * closed most of the old ones, so both read as a line growing or shrinking. Then the mask's width
 * is its style's again and `done` runs. Answers how to stop.
 */
export function retell(
	mask: HTMLElement,
	going: HTMLElement | undefined,
	coming: HTMLElement,
	from: number,
	to: number,
	seconds: number,
	done = () => {},
): () => void {
	const end = () => {
		mask.style.width = '';
		gsap.set(coming, { clearProps: 'opacity' });
		done();
	};
	if (stilled()) {
		end();
		return () => {};
	}
	const swap = to >= from ? 0 : seconds * 0.45;
	const timeline = gsap.timeline({ onComplete: end });
	timeline.fromTo(mask, { width: from }, { width: to, duration: seconds, ease: TURN.ease }, 0);
	if (going) timeline.fromTo(going, { opacity: 1 }, { opacity: 0, duration: 0.06 }, swap);
	timeline.fromTo(coming, { opacity: 0 }, { opacity: 1, duration: 0.1 }, swap + 0.03);
	return () => timeline.kill();
}

/**
 * A Svelte transition for a field's offer, its words marked `data-glide` sliding between the
 * middle and `to`, the left edge its text stands at once entered, and what is marked `data-fade`
 * or holds no such words fading, over the turn's open time; at once where less motion is asked.
 */
export function glide(node: HTMLElement, { to, off = false }: { to: () => number; off?: boolean }) {
	const words = node.querySelector<HTMLElement>('[data-glide]');
	if (off || stilled() || !words) return { duration: 0 };
	const away = to() - words.getBoundingClientRect().left;
	const rest = [
		...[...node.children].filter((child) => !child.contains(words)),
		...node.querySelectorAll('[data-fade]'),
	].filter((one): one is HTMLElement => one instanceof HTMLElement);
	return {
		duration: TURN.open * 1000,
		easing: (t: number) => 1 - (1 - t) ** 3,
		tick: (t: number, u: number) => {
			words.style.transform = `translateX(${u * away}px)`;
			for (const one of rest) one.style.opacity = `${t}`;
		},
	};
}

/** How long a sidebar's list takes to shift to another level. */
export const SHIFT_SECONDS = 0.32;

/** The share of a shift run when a page not rendered ahead begins to load, its list 94% across. */
export const SHIFT_LOADING = 0.6;

/**
 * A sidebar's list moving to another level, as a Svelte transition GSAP draws: going deeper,
 * `toward` 1, the new list comes in from the right as the old leaves left; back up, the reverse.
 */
export function shift(
	node: HTMLElement,
	{ toward, leaving }: { toward: 1 | -1; leaving: boolean },
) {
	if (stilled()) return { duration: 0 };
	const seconds = SHIFT_SECONDS;
	const ease = 'power3.out';
	if (leaving) {
		gsap.to(node, { xPercent: -toward * 100, autoAlpha: 0, duration: seconds, ease });
	} else {
		gsap.fromTo(
			node,
			{ xPercent: toward * 100, autoAlpha: 0 },
			{
				xPercent: 0,
				autoAlpha: 1,
				duration: seconds,
				ease,
				clearProps: 'transform,opacity,visibility',
			},
		);
	}
	return { duration: seconds * 1000 };
}

/**
 * Carries `scroller` back to its top, at once where less motion is asked, and stands aside the
 * moment the reader scrolls it themselves. A page already at its top is left as it is.
 */
export function rise(scroller: HTMLElement): void {
	if (scroller.scrollTop === 0) return;
	if (stilled()) {
		scroller.scrollTop = 0;
		return;
	}
	const state = { top: scroller.scrollTop };
	const seconds = Math.min(0.6, 0.3 + state.top / 6000);
	const giveWay = () => tween.kill();
	const tween = gsap.to(state, {
		top: 0,
		duration: seconds,
		ease: 'power3.out',
		onUpdate: () => {
			scroller.scrollTop = state.top;
		},
		onComplete: () => stop(),
		onInterrupt: () => stop(),
	});
	const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
	const stop = () => {
		for (const name of events) scroller.removeEventListener(name, giveWay);
	};
	for (const name of events) scroller.addEventListener(name, giveWay, { passive: true });
}
