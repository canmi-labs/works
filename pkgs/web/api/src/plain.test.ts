// What a server reads of the api loads outside SvelteKit, as a Worker's second build bundles it.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The modules a server imports by their export, each loaded with nothing in for `$app`. */
const PLAIN = ['contract.ts', 'kept.ts', 'hold.ts'];

/** Every module `entry` reaches by a relative import, itself among them. */
function reached(entry: string, seen = new Set<string>()): Set<string> {
	if (seen.has(entry)) return seen;
	seen.add(entry);
	const text = readFileSync(entry, 'utf8');
	for (const [, specifier] of text.matchAll(/from '(\.[^']+)'/g)) {
		reached(resolve(dirname(entry), specifier!), seen);
	}
	return seen;
}

describe('the plain modules', () => {
	it.each(PLAIN)('%s reaches no SvelteKit module, however far it imports', (file) => {
		for (const module of reached(join(import.meta.dirname, file))) {
			expect(readFileSync(module, 'utf8'), module).not.toMatch(/from '\$app\//);
		}
	});

	it.each(PLAIN)('%s loads with no SvelteKit to resolve `$app`', async (file) => {
		await expect(import(`./${file}`)).resolves.toBeDefined();
	});
});
