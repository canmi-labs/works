/**
 * A copy to the clipboard, its mark a check for a moment after each, a copy again starting the
 * moment over; made while a component sets up.
 */

/** How long a copy's mark stays a check. */
const SHOWN_MS = 1500;

export function copier() {
	let done = $state(false);
	let settle: ReturnType<typeof setTimeout> | undefined;
	return {
		/** Whether a copy was just made, for its mark and the words said for it. */
		get done(): boolean {
			return done;
		},
		async write(text: string): Promise<void> {
			await navigator.clipboard.writeText(text);
			done = true;
			clearTimeout(settle);
			settle = setTimeout(() => (done = false), SHOWN_MS);
		},
	};
}
