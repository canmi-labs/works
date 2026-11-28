// The theme cookie read and written, and the color each choice paints.
import { describe, expect, it } from 'vitest';
import { choiceOf, modeOf, paintOf, parseTheme, sunTheme, themeValue } from './choice.ts';

describe('the theme cookie', () => {
	it('reads back every stored form it writes', () => {
		for (const stored of [
			{ theme: 'light', mode: 'fixed' },
			{ theme: 'dark', mode: 'system' },
			{ theme: 'dark', mode: 'sun', sun: { rise: 565, set: 31 } },
			{ theme: 'light', mode: 'sun', sun: 'night' },
		] as const) {
			expect(parseTheme(themeValue(stored))).toEqual(stored);
		}
	});

	it('reads a bare color as fixed and the older bare system as following it', () => {
		expect(parseTheme('dark')).toEqual({ theme: 'dark', mode: 'fixed' });
		expect(parseTheme('system')).toEqual({ theme: 'light', mode: 'system' });
	});

	it('reads an unknown mode as fixed and a malformed sun as none', () => {
		expect(parseTheme('light&mode=moon&sun=99999-1')).toEqual({ theme: 'light', mode: 'fixed' });
	});

	it('reads nothing from a value that is no color', () => {
		for (const value of [undefined, '', 'blue', 'mode=sun'])
			expect(parseTheme(value)).toBeUndefined();
	});
});

describe('a choice', () => {
	it('is the color where fixed and the mode where it follows', () => {
		expect(choiceOf({ theme: 'dark', mode: 'fixed' })).toBe('dark');
		expect(choiceOf({ theme: 'dark', mode: 'sun' })).toBe('sun');
		expect(modeOf('light')).toBe('fixed');
		expect(modeOf('system')).toBe('system');
	});

	it('paints the system where it follows the sun without one known', () => {
		expect(paintOf('sun', 'dark')).toBe('dark');
		expect(paintOf('sun', 'dark', 'light')).toBe('light');
		expect(paintOf('system', 'light', 'dark')).toBe('light');
		expect(paintOf('dark', 'light', 'light')).toBe('dark');
	});

	it('paints light by day and dark by night, and nothing without a sun', () => {
		const sun = { rise: 600, set: 1200 };
		expect(sunTheme(sun, new Date('2026-01-01T12:00:00Z'))).toBe('light');
		expect(sunTheme(sun, new Date('2026-01-01T22:00:00Z'))).toBe('dark');
		expect(sunTheme(undefined, new Date())).toBeUndefined();
	});
});
