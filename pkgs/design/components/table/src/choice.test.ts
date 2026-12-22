// A table's choice reads back only rows still standing and drops those gone.
import { describe, expect, it } from 'vitest';
import { goneFromChoice, restoredChoice, wholeChoice } from './choice.ts';

describe('restoredChoice', () => {
	it('keeps the kept keys still among the rows, in the order kept', () => {
		expect(restoredChoice(['c', 'a', 'x'], ['a', 'b', 'c'])).toEqual(['c', 'a']);
	});

	it('reads a key kept twice once', () => {
		expect(restoredChoice(['a', 'a'], ['a'])).toEqual(['a']);
	});

	it('reads nothing back where no row may be chosen', () => {
		expect(restoredChoice(['a'], [])).toEqual([]);
	});
});

describe('goneFromChoice', () => {
	it('names the chosen keys no longer among the rows', () => {
		expect(goneFromChoice(new Set(['a', 'b', 'c']), ['b'])).toEqual(['a', 'c']);
	});

	it('names none while every chosen row stands', () => {
		expect(goneFromChoice(['a'], ['a', 'b'])).toEqual([]);
	});
});

describe('wholeChoice', () => {
	it('stands clear with nothing chosen', () => {
		expect(wholeChoice(0, 3)).toEqual({ checked: false, indeterminate: false });
		expect(wholeChoice(0, 0)).toEqual({ checked: false, indeterminate: false });
	});

	it('stands mixed with some chosen and ticked with all', () => {
		expect(wholeChoice(1, 3)).toEqual({ checked: false, indeterminate: true });
		expect(wholeChoice(3, 3)).toEqual({ checked: true, indeterminate: false });
	});
});
