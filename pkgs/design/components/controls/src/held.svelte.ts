/**
 * An act under way, which a control holds its look and its press for until the act is confirmed,
 * spec/design/components.md, "A control holds until its act is confirmed".
 */
export class Held {
	#under = $state(0);

	/** Whether an act is under way, so the control takes no other press. */
	get holding(): boolean {
		return this.#under > 0;
	}

	/** Holds while `act` settles, whatever it comes to, and gives back what it came to. */
	async hold<T>(act: Promise<T>): Promise<T> {
		this.#under += 1;
		try {
			return await act;
		} finally {
			this.#under -= 1;
		}
	}

	/** Runs `act` unless one is under way already, a press made while held coming to nothing. */
	run<T>(act: () => T | Promise<T>): Promise<T> | undefined {
		if (this.holding) return undefined;
		return this.hold(Promise.resolve().then(act));
	}
}

/** Whether a handler's answer is an act still under way. */
export const underWay = (answer: unknown): answer is Promise<unknown> =>
	typeof (answer as Promise<unknown> | null)?.then === 'function';
