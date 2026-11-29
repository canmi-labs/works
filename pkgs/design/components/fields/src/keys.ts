/**
 * Keyboard shortcuts, heard on the window and never while a field takes typing, which keeps every
 * key it is given. The command key is Command on a Mac and Control elsewhere.
 */

/** Fields whose keys are typing, so no shortcut is heard while one has focus. */
const TYPING =
	'textarea, select, [contenteditable]:not([contenteditable=false]), ' +
	'input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], ' +
	'[type=range], [type=color], [type=file])';

/** Whether a field taking typing has focus. */
export function typing(): boolean {
	const focused = document.activeElement;
	return focused instanceof HTMLElement && focused.matches(TYPING);
}

/** A key alone, as `/`, pressed with no modifier. */
export const bare =
	(key: string) =>
	(event: KeyboardEvent): boolean =>
		event.key === key && !event.metaKey && !event.ctrlKey && !event.altKey;

/** A key with the command key, Command on a Mac and Control elsewhere, as Command K. */
export const command =
	(key: string, mac: boolean) =>
	(event: KeyboardEvent): boolean =>
		event.key.toLowerCase() === key &&
		(mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) &&
		!event.altKey &&
		!event.shiftKey;

/** A shortcut as a field holds it, what it answers, its keys drawn, and its name for a reader. */
export interface Shortcut {
	matches: (event: KeyboardEvent) => boolean;
	names: readonly string[];
	aria: string;
}

/** The command key with `key`, ⌘ on a Mac and Ctrl elsewhere, as a field holds it. */
export const commandShortcut = (key: string, mac: boolean): Shortcut => ({
	matches: command(key, mac),
	names: [mac ? '⌘' : 'Ctrl', key.toUpperCase()],
	aria: `${mac ? 'Meta' : 'Control'}+${key.toUpperCase()}`,
});

/**
 * Runs `run` when a key `matches` is pressed outside a field taking typing, the press spent on it
 * alone, as an attachment holding the listener while its element stands.
 */
export function shortcut(matches: (event: KeyboardEvent) => boolean, run: () => void) {
	return (_node: Element): (() => void) => {
		const listen = (event: KeyboardEvent) => {
			if (event.defaultPrevented || event.isComposing || typing() || !matches(event)) return;
			event.preventDefault();
			run();
		};
		window.addEventListener('keydown', listen);
		return () => window.removeEventListener('keydown', listen);
	};
}
