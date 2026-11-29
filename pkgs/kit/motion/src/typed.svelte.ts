/**
 * A title that types its way to a new ending, a letter at a time, back to where it and the new one
 * part and on to the new one's end, so a change caught midway goes on from what is shown. Another
 * start is put at once, as is everything where the reader asks for less motion. See the console's
 * docs/shell.md, "A tab says the page, then whose it is".
 */
import { reducedMotion } from './preference.ts';

/** How long each letter takes, typed or taken back. */
const STEP_MS = 30;

/**
 * A beat every step, kept by a worker, whose timers a tab behind another does not slow as it
 * slows the page's own; the page's own timer where no worker can start.
 */
function beats(beat: () => void): { start(): void; stop(): void } {
	let worker: Worker | undefined;
	let timer: ReturnType<typeof setInterval> | undefined;
	try {
		const source = `let t;onmessage=(e)=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),${STEP_MS})}`;
		const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
		worker = new Worker(url);
		URL.revokeObjectURL(url);
		worker.onmessage = beat;
	} catch {
		worker = undefined;
	}
	return {
		start() {
			if (worker) worker.postMessage(true);
			else {
				clearInterval(timer);
				timer = setInterval(beat, STEP_MS);
			}
		},
		stop() {
			if (worker) worker.postMessage(false);
			else clearInterval(timer);
		},
	};
}

/** How many letters `one` and `other` share from their start. */
function shared(one: string, other: string): number {
	let at = 0;
	while (at < one.length && at < other.length && one[at] === other[at]) at += 1;
	return at;
}

export function typed(first: string) {
	let shown = $state(first);
	let target = first;
	let ticking: ReturnType<typeof beats> | undefined;

	/** One letter toward the target, the beat stopped once it is reached. */
	function step(): void {
		const keep = shared(shown, target);
		if (shown.length > keep) shown = shown.slice(0, -1);
		else if (shown.length < target.length) shown = target.slice(0, shown.length + 1);
		else ticking?.stop();
	}

	return {
		get shown() {
			return shown;
		},
		/** Move toward `to`, typed where it keeps `start`, the part never typed, else at once. */
		to(to: string, start: string, still = false): void {
			target = to;
			if (still || reducedMotion() || !shown.startsWith(start) || !to.startsWith(start)) {
				ticking?.stop();
				shown = to;
				return;
			}
			ticking ??= beats(step);
			ticking.start();
		},
		stop(): void {
			ticking?.stop();
		},
	};
}
