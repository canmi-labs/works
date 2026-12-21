// A control holds while its act is under way and takes no other press until the act settles.
import { describe, expect, it } from 'vitest';
import { Held, underWay } from './held.svelte.ts';

/** An act the test settles by hand. */
function pending<T>() {
	let settle: (value: T) => void = () => {};
	let fail: (reason: unknown) => void = () => {};
	const act = new Promise<T>((resolve, reject) => {
		settle = resolve;
		fail = reject;
	});
	return { act, settle, fail };
}

describe('Held', () => {
	it('holds until the act settles and gives back what it came to', async () => {
		const held = new Held();
		const { act, settle } = pending<string>();
		const done = held.hold(act);
		expect(held.holding).toBe(true);
		settle('kept');
		await expect(done).resolves.toBe('kept');
		expect(held.holding).toBe(false);
	});

	it('lets go of a failed act and passes its failure on', async () => {
		const held = new Held();
		const { act, fail } = pending<never>();
		const done = held.hold(act);
		fail(new Error('refused'));
		await expect(done).rejects.toThrow('refused');
		expect(held.holding).toBe(false);
	});

	it('takes no press while an act is under way', async () => {
		const held = new Held();
		const { act, settle } = pending<number>();
		let runs = 0;
		const first = held.run(() => {
			runs += 1;
			return act;
		});
		expect(held.run(() => (runs += 1))).toBeUndefined();
		settle(1);
		await first;
		expect(runs).toBe(1);
		await held.run(() => (runs += 1));
		expect(runs).toBe(2);
	});
});

describe('underWay', () => {
	it('tells an act from a plain answer', () => {
		expect(underWay(Promise.resolve())).toBe(true);
		expect(underWay(undefined)).toBe(false);
		expect(underWay(false)).toBe(false);
	});
});
