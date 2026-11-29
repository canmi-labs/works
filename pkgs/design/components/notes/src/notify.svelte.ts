/**
 * The notices a page raises where no card stands to say them in its foot, as a table's switch
 * refused: each a line in a tone, standing a while in the corner and going by itself, its time
 * held while pointed at or focused. spec/design/components.md, "A notice says what has no card
 * to say it".
 */

/** How a notice reads, as the status tokens color it. */
export type Tone = 'critical' | 'warning' | 'success' | 'info';

export interface Notice {
	id: number;
	tone: Tone;
	words: string;
}

/** How long a notice stands before it goes by itself. */
export const NOTICE_MS = 6000;
/** How many stand at once, the oldest going as one more comes. */
export const NOTICES_AT_ONCE = 3;

/** A notice's time, what is left of it and when it last began running, none while held. */
interface Clock {
	left: number;
	since: number | undefined;
	timer: ReturnType<typeof setTimeout> | undefined;
}

let next = 1;
const clocks = new Map<number, Clock>();

/** The notices standing, oldest first, as the corner draws them. */
export const notices: { list: Notice[] } = $state({ list: [] });

/** Takes `id` away now, its time stopped. */
export function dismiss(id: number): void {
	const clock = clocks.get(id);
	if (clock?.timer) clearTimeout(clock.timer);
	clocks.delete(id);
	notices.list = notices.list.filter((one) => one.id !== id);
}

/** Runs `id`'s time on from what is left of it. */
function run(id: number): void {
	const clock = clocks.get(id);
	if (!clock || clock.since !== undefined) return;
	clock.since = Date.now();
	clock.timer = setTimeout(() => dismiss(id), clock.left);
}

/** Holds `id`'s time where it stands, as the reader points at it or focuses it. */
export function hold(id: number): void {
	const clock = clocks.get(id);
	if (!clock || clock.since === undefined) return;
	if (clock.timer) clearTimeout(clock.timer);
	clock.left = Math.max(0, clock.left - (Date.now() - clock.since));
	clock.since = undefined;
	clock.timer = undefined;
}

/** Lets `id`'s time run on once the reader leaves it, from what was left, not anew. */
export const release = (id: number): void => run(id);

/** Raises a notice in the corner, answering its id; the oldest goes past `NOTICES_AT_ONCE`. */
export function notify({ tone, words }: { tone: Tone; words: string }): number {
	const id = next++;
	notices.list = [...notices.list, { id, tone, words }];
	clocks.set(id, { left: NOTICE_MS, since: undefined, timer: undefined });
	run(id);
	while (notices.list.length > NOTICES_AT_ONCE) dismiss(notices.list[0]?.id ?? id);
	return id;
}
