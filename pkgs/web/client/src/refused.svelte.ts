/**
 * What a command was refused for, said for as long as what was sent stands unchanged, so the words
 * leave once the person changes what they sent. `key` is what was sent, written as one string.
 */
import type { Sent } from './send.ts';

export function refused() {
	let held: { key: string; words: string } | undefined = $state();
	return {
		/** The refusal's words while `key` is what was refused. */
		of(key: string): string | undefined {
			return held?.key === key ? held.words : undefined;
		},
		set(key: string, words: string): void {
			held = { key, words };
		},
		/** Whether `sent` was taken, its words kept against `key` where it was refused. */
		accepted<T>(key: string, sent: Sent<T>): sent is Extract<Sent<T>, { ok: true }> {
			if (sent.ok) return true;
			held = { key, words: sent.message };
			return false;
		},
	};
}
