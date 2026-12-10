import { describe, expect, it, vi } from 'vitest';
import { everyMinute, zoneClock, zoneGroups } from './zones.ts';

const ZONES = [
	'UTC',
	'Africa/Lagos',
	'America/New_York',
	'America/North_Dakota/New_Salem',
	'Asia/Shanghai',
	'Europe/Paris',
];

describe('zoneGroups', () => {
	it('puts suggested zones first and each other zone under its region once', () => {
		expect(zoneGroups(ZONES, '', ['UTC', 'Asia/Shanghai', 'UTC'])).toEqual([
			{ heading: 'Suggested', zones: ['UTC', 'Asia/Shanghai'] },
			{ heading: 'Africa', zones: ['Africa/Lagos'] },
			{ heading: 'America', zones: ['America/New_York', 'America/North_Dakota/New_Salem'] },
			{ heading: 'Europe', zones: ['Europe/Paris'] },
		]);
	});

	it('keeps a zone with no region in the last group and leaves out a suggestion not listed', () => {
		const groups = zoneGroups(ZONES, '', ['Mars/Olympus', undefined]);
		expect(groups.map((group) => group.heading)).toEqual([
			'Africa',
			'America',
			'Asia',
			'Europe',
			'Other',
		]);
		expect(groups.at(-1)?.zones).toEqual(['UTC']);
	});

	it('finds a zone with spaces standing for its separators and in any case', () => {
		expect(zoneGroups(ZONES, 'NEW york', [])).toEqual([
			{ heading: null, zones: ['America/New_York'] },
		]);
		expect(zoneGroups(ZONES, 'shang', ['UTC'])).toEqual([
			{ heading: null, zones: ['Asia/Shanghai'] },
		]);
	});

	it('ranks a zone whose city begins with the search before one naming it elsewhere', () => {
		expect(zoneGroups(ZONES, 'new', [])[0]?.zones).toEqual([
			'America/New_York',
			'America/North_Dakota/New_Salem',
		]);
		expect(zoneGroups(ZONES, 'north', [])[0]?.zones).toEqual(['America/North_Dakota/New_Salem']);
	});

	it('gives no group where nothing matches', () => {
		expect(zoneGroups(ZONES, 'beijing', [])).toEqual([]);
	});
});

describe('zoneClock', () => {
	it('says the time of day in the zone on a 24 hour clock', () => {
		const at = Date.parse('2026-11-08T18:30:00Z');
		expect(zoneClock('Asia/Shanghai', at)).toBe('02:30');
		expect(zoneClock('America/New_York', at)).toBe('13:30');
	});
});

describe('everyMinute', () => {
	it('tells the time at once and at each minute until stopped', () => {
		vi.useFakeTimers();
		vi.setSystemTime(Date.parse('2026-11-08T18:30:40Z'));
		const told: number[] = [];
		const stop = everyMinute((at) => told.push(at));
		expect(told).toHaveLength(1);
		vi.advanceTimersByTime(19_999);
		expect(told).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(told.at(-1)).toBe(Date.parse('2026-11-08T18:31:00Z'));
		vi.advanceTimersByTime(60_000);
		expect(told.at(-1)).toBe(Date.parse('2026-11-08T18:32:00Z'));
		stop();
		vi.advanceTimersByTime(180_000);
		expect(told).toHaveLength(3);
		vi.useRealTimers();
	});
});
