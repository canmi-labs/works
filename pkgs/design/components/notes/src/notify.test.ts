// A notice stands a while and goes by itself, its time held while pointed at, and three at most.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dismiss, hold, NOTICE_MS, notices, notify, release } from './notify.svelte.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	// A copy, as each dismissal takes its notice out of the list.
	for (const one of notices.list.slice()) dismiss(one.id);
	vi.useRealTimers();
});

const words = () => notices.list.map((one) => one.words);

describe('a notice', () => {
	it('goes by itself once its time has run', () => {
		notify({ tone: 'critical', words: 'one' });
		vi.advanceTimersByTime(NOTICE_MS - 1);
		expect(words()).toEqual(['one']);
		vi.advanceTimersByTime(1);
		expect(words()).toEqual([]);
	});

	it('holds its time while pointed at, and runs on from what was left once left', () => {
		const id = notify({ tone: 'warning', words: 'held' });
		vi.advanceTimersByTime(NOTICE_MS - 1000);
		hold(id);
		vi.advanceTimersByTime(NOTICE_MS * 3);
		expect(words()).toEqual(['held']);
		release(id);
		vi.advanceTimersByTime(999);
		expect(words()).toEqual(['held']);
		vi.advanceTimersByTime(1);
		expect(words()).toEqual([]);
	});

	it('closes at once when dismissed', () => {
		const id = notify({ tone: 'info', words: 'gone' });
		dismiss(id);
		expect(words()).toEqual([]);
	});

	it('gives one standing its time again rather than say the same twice', () => {
		const said = { tone: 'critical', words: 'same', detail: 'why' } as const;
		const id = notify(said);
		vi.advanceTimersByTime(NOTICE_MS - 1);
		expect(notify(said)).toBe(id);
		expect(words()).toEqual(['same']);
		vi.advanceTimersByTime(NOTICE_MS - 1);
		expect(words()).toEqual(['same']);
		vi.advanceTimersByTime(1);
		expect(words()).toEqual([]);
		notify(said);
		notify({ ...said, detail: 'another why' });
		expect(words()).toEqual(['same', 'same']);
	});

	it('keeps one pointed at held where it is said again', () => {
		const id = notify({ tone: 'critical', words: 'held' });
		hold(id);
		notify({ tone: 'critical', words: 'held' });
		vi.advanceTimersByTime(NOTICE_MS * 2);
		expect(words()).toEqual(['held']);
		release(id);
		vi.advanceTimersByTime(NOTICE_MS);
		expect(words()).toEqual([]);
	});

	it('stands three at most, the oldest going as one more comes', () => {
		for (const one of ['a', 'b', 'c', 'd']) notify({ tone: 'success', words: one });
		expect(words()).toEqual(['b', 'c', 'd']);
	});
});
