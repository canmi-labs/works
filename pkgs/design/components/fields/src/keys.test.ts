// Which presses a shortcut answers, the command key Command on a Mac and Control elsewhere.
import { describe, expect, it } from 'vitest';
import { bare, command, commandShortcut } from './keys.ts';

/** A press of `key` with the modifiers named. */
const press = (
	key: string,
	held: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey', boolean>> = {},
) =>
	({
		key,
		metaKey: false,
		ctrlKey: false,
		altKey: false,
		shiftKey: false,
		...held,
	}) as KeyboardEvent;

describe('command', () => {
	it('answers Command K on a Mac and Control K elsewhere, either case of the letter', () => {
		expect(command('k', true)(press('k', { metaKey: true }))).toBe(true);
		expect(command('k', true)(press('K', { metaKey: true }))).toBe(true);
		expect(command('k', false)(press('k', { ctrlKey: true }))).toBe(true);
	});

	it('answers no other modifier, nor both command keys at once', () => {
		expect(command('k', true)(press('k', { ctrlKey: true }))).toBe(false);
		expect(command('k', false)(press('k', { metaKey: true }))).toBe(false);
		expect(command('k', true)(press('k', { metaKey: true, ctrlKey: true }))).toBe(false);
		expect(command('k', true)(press('k', { metaKey: true, shiftKey: true }))).toBe(false);
		expect(command('k', true)(press('k', { metaKey: true, altKey: true }))).toBe(false);
	});
});

describe('bare', () => {
	it('answers the key alone', () => {
		expect(bare('/')(press('/'))).toBe(true);
		expect(bare('/')(press('/', { metaKey: true }))).toBe(false);
		expect(bare('/')(press('?'))).toBe(false);
	});
});

describe('commandShortcut', () => {
	it('draws and names its keys as each platform writes them', () => {
		expect(commandShortcut('k', true)).toMatchObject({ names: ['⌘', 'K'], aria: 'Meta+K' });
		expect(commandShortcut('k', false)).toMatchObject({ names: ['Ctrl', 'K'], aria: 'Control+K' });
	});
});
