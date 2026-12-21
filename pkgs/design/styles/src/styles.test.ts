import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTRACT } from '../../contract/src/index.ts';

/** The directory the styles stand in, beside the frame's sheets and each style's palette. */
const STYLES = import.meta.dirname;

/** Each style, a stylesheet giving the contract its values; the other sheets here are no style. */
const STYLE_SHEETS = ['mono.css'];

/** The names a rule declares, from its selector's opening brace to its close. */
function declared(css: string, selector: RegExp): string[] {
	const start = css.search(selector);
	const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
	return [...body.matchAll(/^\t(--[a-z0-9-]+):/gm)].map(([, name]) => name as string);
}

/** Each style laid over another, which gives the contract the rest of its values. */
const OVER_STYLES = ['concrete.css'];

describe.each(OVER_STYLES)('%s', (file) => {
	const css = readFileSync(join(STYLES, file), 'utf8');

	it("puts every name it declares under the contract's groups", () => {
		const groups = CONTRACT.map(({ group }) => `--${group}`);
		for (const name of declared(css, /^:root,/m)) {
			expect(groups.some((group) => name === group || name.startsWith(`${group}-`))).toBe(true);
		}
	});
});

describe.each(STYLE_SHEETS)('%s', (file) => {
	const css = readFileSync(join(STYLES, file), 'utf8');

	it("gives every name in the contract a value, on the root and on either theme's mark", () => {
		const names = declared(css, /^:root,\n\[data-theme='light'\],\n\[data-theme='dark'\] \{/m);
		for (const name of CONTRACT.flatMap((group) => group.names)) {
			expect(names).toContain(name);
		}
	});

	it("puts every name it declares under the contract's groups, or its own parameters", () => {
		const groups = CONTRACT.map(({ group }) => `--${group}`);
		for (const name of declared(css, /^:root,/m)) {
			expect(groups.some((group) => name === group || name.startsWith(`${group}-`))).toBe(true);
		}
	});
});

/**
 * Mono's grays read off its stylesheets: each name's value in a block, a `var()` put in from the
 * block or the palette's. Only what this test needs: plain oklch grays and one level of reference.
 */
describe('mono', () => {
	const mono = readFileSync(join(STYLES, 'mono.css'), 'utf8');
	const palette = readFileSync(join(STYLES, 'palette.css'), 'utf8');

	/** The body of the first rule whose selector list starts as `head` does. */
	const block = (css: string, head: RegExp) => {
		const start = css.search(head);
		return css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
	};
	const value = (body: string, name: string) =>
		new RegExp(`^\\t${name}:\\s*([^;]+);`, 'm').exec(body)?.[1]?.replace(/\s+/g, ' ').trim();

	const light = block(mono, /^:root,\n\[data-theme='light'\]/m);
	// The dark's own rule stands after a blank line; the first rule's list ends on the same mark.
	const dark = block(mono, /(?<=\n\n)\[data-theme='dark'\] \{/);
	const paletteLight = block(palette, /^:root,\n\[data-theme='light'\]/m);
	const paletteDark = block(palette, /(?<=\n\n)\[data-theme='dark'\] \{/);

	/** A name in a theme: the dark's own value where it gives one, else the light's. */
	function read(name: string, theme: 'light' | 'dark'): string {
		const own = theme === 'dark' ? (value(dark, name) ?? value(light, name)) : value(light, name);
		if (!own) throw new Error(`${name} has no value in the ${theme}`);
		return own.replace(/var\((--[\w-]+)\)/g, (_, ref: string) => {
			const fromPalette = theme === 'dark' ? value(paletteDark, ref) : value(paletteLight, ref);
			return fromPalette ?? read(ref, theme);
		});
	}

	/** An oklch gray's lightness and its alpha, which is 1 where none is written. */
	function gray(css: string): { l: number; alpha: number } {
		const [, l, alpha] = /oklch\(([\d.]+) 0 0(?: \/ ([\d.]+))?\)/.exec(css) ?? [];
		return { l: Number(l), alpha: alpha === undefined ? 1 : Number(alpha) };
	}

	/** sRGB's encoding and its inverse, and CIELAB's lightness of a linear luminance. */
	const encode = (y: number) => (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055);
	const decode = (s: number) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
	const lStar = (y: number) => (y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (y * 24389) / 27);

	/** How far `css`, laid on the theme's base as a browser blends it, stands off the base in L*. */
	function step(css: string, theme: 'light' | 'dark'): number {
		const base = gray(read('--background-base', theme)).l ** 3;
		const { l, alpha } = gray(css);
		const laid = encode(base) * (1 - alpha) + encode(l ** 3) * alpha;
		return Math.abs(lStar(decode(laid)) - lStar(base));
	}

	it.each([
		'--background-surface',
		'--interaction-subtle',
		'--interaction-muted',
		'--interaction-default',
		'--interaction-strong',
		'--border-subtle',
		'--border-default',
		'--border-strong',
	])("steps %s off the base 1.5 times as far in the dark's L* as in the light's", (name) => {
		const ratio = step(read(name, 'dark'), 'dark') / step(read(name, 'light'), 'light');
		expect(ratio).toBeCloseTo(1.5, 1);
	});

	const STEPS = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `--interaction-step-${n}`);
	const laid = (name: string, theme: 'light' | 'dark') =>
		step(`oklch(${theme === 'dark' ? 1 : 0} 0 0 / ${read(name, theme)})`, theme);

	it('starts the ladder 2.32 off the base in the light', () => {
		expect(laid('--interaction-step-0', 'light')).toBeCloseTo(2.32, 1);
	});

	it.each(STEPS.slice(1))('steps %s 1.5 times as far off the base as the step before', (name) => {
		const before = STEPS[STEPS.indexOf(name) - 1] as string;
		for (const theme of ['light', 'dark'] as const) {
			expect(laid(name, theme) / laid(before, theme)).toBeCloseTo(1.5, 1);
		}
	});

	it.each(STEPS)("steps %s 1.5 times as far in the dark's L* as in the light's", (name) => {
		expect(laid(name, 'dark') / laid(name, 'light')).toBeCloseTo(1.5, 1);
	});

	it('mixes each rank in at 1.5 times the one before, and the dark at 1.5 times the light', () => {
		const ranks = ['subtle', 'muted', 'default', 'strong'].map((rank) => `--mix-${rank}`);
		const share = (name: string, theme: 'light' | 'dark') => Number.parseFloat(read(name, theme));
		for (const [index, name] of ranks.entries()) {
			expect(share(name, 'dark') / share(name, 'light')).toBeCloseTo(1.5, 2);
			if (index > 0) {
				const before = ranks[index - 1] as string;
				for (const theme of ['light', 'dark'] as const) {
					expect(share(name, theme) / share(before, theme)).toBeCloseTo(1.5, 2);
				}
			}
		}
	});

	it('keeps the neutral at L* 50, one value in both themes', () => {
		expect(read('--background-neutral', 'dark')).toBe(read('--background-neutral', 'light'));
		expect(lStar(gray(read('--background-neutral', 'light')).l ** 3)).toBeCloseTo(50, 0);
	});
});
