// The theme the server settles, the cookies a switch writes, and the script before first paint.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { settleTheme, storedTheme, themeCookies, themeScript } from './index.ts';

/** A page whose cookie holds `cookie` and whose system is dark where `dark`. */
function pageWith(cookie: string, dark = false) {
	const marks: Record<string, string> = {};
	const root = {
		getAttribute: (name: string) => marks[name] ?? null,
		setAttribute: (name: string, value: string) => (marks[name] = value),
		classList: { add() {}, remove() {} },
	};
	vi.stubGlobal('document', {
		cookie,
		documentElement: root,
		body: null,
		hidden: false,
		addEventListener() {},
	});
	vi.stubGlobal('matchMedia', () => ({ matches: dark, addEventListener() {} }));
	return marks;
}

afterEach(() => vi.unstubAllGlobals());

describe('settleTheme', () => {
	it('settles no cookie as following the system', () => {
		expect(settleTheme(undefined, undefined)).toEqual({
			choice: 'system',
			value: 'light&mode=system',
		});
	});

	it('takes in today’s sun where the server knows it, and keeps the last one where not', () => {
		expect(settleTheme('dark&mode=sun', { rise: 565, set: 31 }).value).toBe(
			'dark&mode=sun&sun=565-31',
		);
		expect(settleTheme('dark&mode=sun&sun=day', undefined).value).toBe('dark&mode=sun&sun=day');
	});
});

describe('themeCookies', () => {
	it('ends the host’s own cookie before writing the domain’s', () => {
		const [own, kept] = themeCookies({ theme: 'dark', mode: 'fixed' }, '.example.com');
		expect(own).toBe('theme=;path=/;max-age=0');
		expect(kept).toMatch(
			/^theme=dark&mode=fixed;path=\/;max-age=\d+;SameSite=Lax;domain=\.example\.com$/,
		);
	});
});

describe('storedTheme', () => {
	it('reads the cookie the page holds, and none where it is not encoded right', () => {
		pageWith('theme=dark%26mode%3Dfixed');
		expect(storedTheme()).toEqual({ theme: 'dark', mode: 'fixed' });
		pageWith('theme=%E0%A4%A');
		expect(storedTheme()).toBeUndefined();
	});
});

describe('themeScript', () => {
	it('marks the page by a fixed choice before the first frame', () => {
		const marks = pageWith('theme=dark&mode=fixed');
		new Function(themeScript)();
		expect(marks['data-theme']).toBe('dark');
	});

	it('marks the page by the system where the cookie is not encoded right', () => {
		const marks = pageWith('theme=%E0%A4%A', true);
		new Function(themeScript)();
		expect(marks['data-theme']).toBe('dark');
	});
});
