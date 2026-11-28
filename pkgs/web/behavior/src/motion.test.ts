// The motion cookie read, in the page and by the script run before the first frame.
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/state', () => ({ page: { data: {} } }));
const { motion, motionScript } = await import('./motion.ts');

/** A page whose cookie holds `cookie` and whose device asks for less motion where `reduces`. */
function pageWith(cookie: string, reduces = false) {
	const marks: Record<string, string> = {};
	const written: string[] = [];
	const document = {
		get cookie() {
			return cookie;
		},
		set cookie(value: string) {
			written.push(value);
		},
		documentElement: { setAttribute: (name: string, value: string) => (marks[name] = value) },
	};
	vi.stubGlobal('document', document);
	vi.stubGlobal('window', { matchMedia: () => ({ matches: reduces }) });
	vi.stubGlobal('matchMedia', () => ({ matches: reduces }));
	return { marks, written };
}

afterEach(() => vi.unstubAllGlobals());

describe('motion', () => {
	it('reads a fixed choice and one that follows the device', () => {
		expect(motion.spec.read('reduce&mode=fixed')).toEqual({ reduce: true, follow: false });
		expect(motion.spec.read('full&mode=device')).toEqual({ reduce: false, follow: true });
	});

	it('reads nothing it knows as full motion, as the script writes the device in before it', () => {
		expect(motion.spec.read('sideways')).toEqual({ reduce: false, follow: false });
		expect(motion.spec.read(undefined)).toEqual({ reduce: false, follow: false });
	});

	it('writes the choice as the script reads it', () => {
		expect(motion.spec.write?.({ reduce: true, follow: true })).toBe('reduce&mode=device');
	});
});

describe('motionScript', () => {
	it('marks the page by the cookie before the first frame', () => {
		const { marks } = pageWith('motion=reduce&mode=fixed');
		new Function(motionScript(undefined))();
		expect(marks['data-motion']).toBe('reduce');
	});

	it('marks the page by the device, and keeps it, where the cookie is not encoded right', () => {
		const { marks, written } = pageWith('motion=%E0%A4%A', true);
		new Function(motionScript(undefined))();
		expect(marks['data-motion']).toBe('reduce');
		expect(written[0]).toMatch(/^motion=reduce&mode=fixed;/);
	});
});
