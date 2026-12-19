// The one value many things move by, drawn to where it was last sent and turned midway.
import { describe, expect, it } from 'vitest';
import { drawn } from './index.ts';

const FRAME = 1 / 60;

/** Every frame from `at` drawn to `to` over `seconds`, with the speed each ends at. */
function frames(at: { place: number; speed: number }, to: number, seconds: number) {
	const seen = [at];
	for (let t = 0; t < seconds; t += FRAME) {
		const last = seen[seen.length - 1] ?? at;
		seen.push(drawn(last.place, last.speed, to, FRAME));
	}
	return seen;
}

describe('a value pursued', () => {
	it('comes to rest within a third of a second and never passes its end', () => {
		const seen = frames({ place: 0, speed: 0 }, 1, 0.33);
		expect(seen.every((one) => one.place <= 1)).toBe(true);
		expect(seen.at(-1)?.place).toBeCloseTo(1, 2);
	});

	it('stands where it would whatever the frame rate', () => {
		const half = drawn(0, 0, 1, 0.05);
		expect(drawn(half.place, half.speed, 1, 0.05).place).toBeCloseTo(drawn(0, 0, 1, 0.1).place, 10);
	});

	it('turns from where it stands at the speed it had', () => {
		const midway = frames({ place: 0, speed: 0 }, 1, 0.06).at(-1) ?? { place: 0, speed: 0 };
		const next = drawn(midway.place, midway.speed, 0, 0.0001);
		expect(next.place).toBeCloseTo(midway.place, 2);
		expect(Math.abs(next.speed - midway.speed)).toBeLessThan(0.2);
		expect(frames(midway, 0, 0.4).at(-1)?.place).toBeCloseTo(0, 2);
	});
});
