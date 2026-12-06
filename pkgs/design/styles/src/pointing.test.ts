// A wash under the pointer is drawn on a mouse alone, as `pointer.fine` of the scale has it.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The package's root, whose components and layouts are read. */
const ROOT = join(import.meta.dirname, '..', '..');

/** Every component's and layout's source, as a touch screen would draw it. */
const sources = ['components', 'layouts'].flatMap((top) =>
	readdirSync(join(ROOT, top), { recursive: true, encoding: 'utf8' })
		.filter((file) => /\.(svelte|ts)$/.test(file) && !file.endsWith('.test.ts'))
		.map((file) => join(top, file)),
);

describe('a hover', () => {
	it.each(sources)('in %s is drawn under a fine pointer alone', (file) => {
		const text = readFileSync(join(ROOT, file), 'utf8');
		expect(text.match(/'(:hover[^']*)':\s*'/g) ?? []).toEqual([]);
	});
});
