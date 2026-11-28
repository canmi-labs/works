/**
 * What the theme cookie holds: the color last painted, how it is kept, and today's sun. Its rules
 * are spec/kit/theme.md.
 */
import { isDay, parseSun, sunText, type Sun } from './sun.ts';

export type Theme = 'light' | 'dark';

/** How the stored color is kept: as it is, after the system, or after the sun. */
export type Mode = 'fixed' | 'system' | 'sun';

/** What a person chooses: a color fixed, or one of the two that follow something. */
export type Choice = Theme | 'system' | 'sun';

export const CHOICES = ['light', 'dark', 'system', 'sun'] as const satisfies readonly Choice[];

/** The cookie's value read whole. `theme` is the color last painted, whatever the mode. */
export interface Stored {
	theme: Theme;
	mode: Mode;
	sun?: Sun;
}

/**
 * Read a `theme` cookie's value, `dark&mode=sun&sun=565-31`. A bare color is `fixed`, and the
 * console's older `system` is that mode; anything else is no cookie at all.
 */
export function parseTheme(value: string | undefined): Stored | undefined {
	if (!value) return undefined;
	const [theme] = value.split('&');
	if (theme === 'system') return { theme: 'light', mode: 'system' };
	if (theme !== 'light' && theme !== 'dark') return undefined;
	const fields = new URLSearchParams(value);
	const field = fields.get('mode');
	const mode: Mode = field === 'system' || field === 'sun' ? field : 'fixed';
	const sun = parseSun(fields.get('sun'));
	return sun ? { theme, mode, sun } : { theme, mode };
}

/** The cookie's value, the color first and bare so a reader older than the mode still reads it. */
export function themeValue(stored: Stored): string {
	const sun = stored.sun ? `&sun=${sunText(stored.sun)}` : '';
	return `${stored.theme}&mode=${stored.mode}${sun}`;
}

export function choiceOf(stored: Stored): Choice {
	return stored.mode === 'fixed' ? stored.theme : stored.mode;
}

export function modeOf(choice: Choice): Mode {
	return choice === 'system' || choice === 'sun' ? choice : 'fixed';
}

/** The color a choice paints, given what the system and the sun say right now. */
export function paintOf(choice: Choice, system: Theme, sun?: Theme): Theme {
	if (choice === 'system') return system;
	if (choice === 'sun') return sun ?? system;
	return choice;
}

/** The color the sun paints at `now`, or nothing where the server knew no coordinates. */
export function sunTheme(sun: Sun | undefined, now: Date): Theme | undefined {
	if (!sun) return undefined;
	return isDay(sun, now) ? 'light' : 'dark';
}
