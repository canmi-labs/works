// A call's contract read as data, its address and whether it asks a proof.
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ dev: true }));
vi.mock('$app/env', () => env);
const { addressOf, canonical, provedFor } = await import('./contract.ts');
type Contract = import('./contract.ts').Contract;

const label = (): Contract => ({
	revision: 1,
	parameters: v.object({ name: v.pipe(v.string(), v.minLength(1, 'Name it.')) }),
	answer: v.object({ taken: v.boolean() }),
});

describe('provedFor', () => {
	it('asks a proof always, never, or where the field named holds a value listed', () => {
		expect(provedFor({ ...label(), proved: true }, {})).toBe(true);
		expect(provedFor(label(), {})).toBe(false);
		const role = { ...label(), proved: { field: 'act', among: ['primary', 'backup'] } };
		expect(provedFor(role, { act: 'primary' })).toBe(true);
		expect(provedFor(role, { act: 'notify' })).toBe(false);
		expect(provedFor(role, undefined)).toBe(false);
	});
});

describe('canonical', () => {
	it('drops functions, keys under a tilde and messages, and sorts every key', () => {
		const read = canonical({
			b: 1,
			message: 'x',
			'~run': () => 1,
			check: () => true,
			a: { d: 2, c: 3 },
		});
		expect(JSON.stringify(read)).toBe('{"a":{"c":3,"d":2},"b":1}');
	});

	it('reads two schemas accepting one shape the same, whatever their messages', () => {
		const one = v.object({ code: v.pipe(v.string(), v.regex(/^\d{6}$/, 'Enter six digits.')) });
		const other = v.object({ code: v.pipe(v.string(), v.regex(/^\d{6}$/, 'Six, please.')) });
		expect(canonical(other)).toEqual(canonical(one));
		expect(canonical(v.object({ code: v.number() }))).not.toEqual(canonical(one));
	});
});

describe('addressOf', () => {
	it('is the name in development', () => {
		env.dev = true;
		expect(addressOf('label', label())).toBe('label');
	});

	it('is eight hex digits in a build, moving with the contract and not with a message', () => {
		env.dev = false;
		const address = addressOf('label', label());
		expect(address).toMatch(/^[0-9a-f]{8}$/);
		expect(addressOf('label', label())).toBe(address);
		const reworded = {
			...label(),
			parameters: v.object({ name: v.pipe(v.string(), v.minLength(1, 'Say it.')) }),
		};
		expect(addressOf('label', reworded)).toBe(address);
		expect(addressOf('label', { ...label(), revision: 2 })).not.toBe(address);
		env.dev = true;
	});
});
