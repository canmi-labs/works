// Today's sun worked out from a place, as the theme cookie keeps it, against times known for it.
import { describe, expect, it } from 'vitest';
import { isDay, parseSun, sunOf, sunText, type Sun } from './sun.ts';

/** Minutes past midnight UTC of `hour`:`minute`. */
const at = (hour: number, minute: number) => hour * 60 + minute;
const near = (sun: Sun, rise: number, set: number) => {
	if (typeof sun === 'string') throw new Error(`the sun stays ${sun}`);
	expect(Math.abs(sun.rise - rise)).toBeLessThanOrEqual(4);
	expect(Math.abs(sun.set - set)).toBeLessThanOrEqual(4);
};

describe('sunOf', () => {
	it('gives New York its June sunrise and a sunset past midnight UTC', () => {
		near(sunOf(40.7128, -74.006, new Date('2026-06-21T12:00:00Z')), at(9, 25), at(0, 31));
	});

	it('gives London its equinox sun, a day about twelve hours long', () => {
		near(sunOf(51.5074, -0.1278, new Date('2026-03-20T12:00:00Z')), at(6, 3), at(18, 13));
	});

	it('keeps the sun up or down all day past the Arctic Circle at the solstices', () => {
		expect(sunOf(69.6496, 18.956, new Date('2026-06-21T12:00:00Z'))).toBe('day');
		expect(sunOf(69.6496, 18.956, new Date('2026-12-21T12:00:00Z'))).toBe('night');
	});

	it('reads the date by its UTC day, whatever hour it is', () => {
		const early = sunOf(35.68, 139.69, new Date('2026-04-10T00:30:00Z'));
		const late = sunOf(35.68, 139.69, new Date('2026-04-10T23:30:00Z'));
		expect(early).toEqual(late);
	});
});

describe('isDay', () => {
	const city: Sun = { rise: at(9, 25), set: at(0, 31) };

	it('tells day from night across a day that wraps past midnight UTC', () => {
		expect(isDay(city, new Date('2026-06-21T20:00:00Z'))).toBe(true);
		expect(isDay(city, new Date('2026-06-22T00:10:00Z'))).toBe(true);
		expect(isDay(city, new Date('2026-06-22T03:00:00Z'))).toBe(false);
	});

	it('counts sunrise as day and sunset as night', () => {
		expect(isDay(city, new Date('2026-06-21T09:25:00Z'))).toBe(true);
		expect(isDay(city, new Date('2026-06-22T00:31:00Z'))).toBe(false);
	});

	it('answers a sun that stays up or down by itself', () => {
		expect(isDay('day', new Date())).toBe(true);
		expect(isDay('night', new Date())).toBe(false);
	});
});

describe('the sun in the cookie', () => {
	it('reads back what it wrote', () => {
		for (const sun of [{ rise: 565, set: 31 }, 'day', 'night'] as const) {
			expect(parseSun(sunText(sun))).toEqual(sun);
		}
	});

	it('reads nothing from a time past the day, a malformed value or none', () => {
		for (const text of ['1440-31', '565-', '-31', 'noon', '', null, undefined]) {
			expect(parseSun(text)).toBeUndefined();
		}
	});
});
