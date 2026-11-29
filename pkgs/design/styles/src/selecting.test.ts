// What a person may select, and a click that ends a selection, the browser's parts stubbed.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { headProps, selectable, selectingIn } from './selecting.ts';

/** A node holding `inside` and no other, as `contains` answers for it. */
const nodeHolding = (...inside: object[]) =>
	({ contains: (other: object) => inside.includes(other) }) as unknown as Node;

/** A selection from `anchorNode` to `focusNode` reading `text`. */
const selection = (text: string, anchorNode: object | null, focusNode = anchorNode) =>
	({
		isCollapsed: text === '',
		toString: () => text,
		anchorNode,
		focusNode,
	}) as unknown as Selection;

describe('selectingIn', () => {
	const word = {};
	const elsewhere = {};

	it('holds where a selection begins or ends inside the node', () => {
		const node = nodeHolding(word);
		expect(selectingIn(node, selection('example.com', word))).toBe(true);
		expect(selectingIn(node, selection('example.com', elsewhere, word))).toBe(true);
	});

	it('holds not for a click with nothing selected, nor a selection elsewhere', () => {
		const node = nodeHolding(word);
		expect(selectingIn(node, selection('', word))).toBe(false);
		expect(selectingIn(node, selection('other', elsewhere))).toBe(false);
		expect(selectingIn(node, null)).toBe(false);
	});
});

describe('selectable', () => {
	afterEach(() => vi.unstubAllGlobals());

	/** An element `selectable` is attached to, its click listener kept to be fired. */
	function attached() {
		const word = {};
		const listeners: ((event: MouseEvent) => void)[] = [];
		const node = {
			draggable: true,
			contains: (other: object) => other === word,
			addEventListener: (_name: string, listener: (event: MouseEvent) => void) =>
				listeners.push(listener),
			removeEventListener: vi.fn(),
		};
		const detach = selectable(node as unknown as HTMLElement);
		const click = () => {
			const event = { preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
			for (const listener of listeners) listener(event as unknown as MouseEvent);
			return event;
		};
		return { node, word, click, detach };
	}

	it('is never dragged, so a drag inside it selects', () => {
		expect(attached().node.draggable).toBe(false);
	});

	it('lets a plain click through to navigate or toggle', () => {
		const { click } = attached();
		vi.stubGlobal('getSelection', () => selection('', null));
		const event = click();
		expect(event.preventDefault).not.toHaveBeenCalled();
		expect(event.stopImmediatePropagation).not.toHaveBeenCalled();
	});

	it('stops a click that ends a selection made inside it', () => {
		const { click, word } = attached();
		vi.stubGlobal('getSelection', () => selection('example.com', word));
		const event = click();
		expect(event.preventDefault).toHaveBeenCalled();
		expect(event.stopImmediatePropagation).toHaveBeenCalled();
	});

	it('lets go of its listener once detached', () => {
		const { node, detach } = attached();
		detach();
		expect(node.removeEventListener).toHaveBeenCalledWith('click', expect.any(Function), {
			capture: true,
		});
	});
});

describe('headProps', () => {
	it('drops what only a button takes and stands as one, focusable while enabled', () => {
		const props = { type: 'button', disabled: false, 'aria-expanded': 'false', id: 'a' };
		expect(headProps(props)).toEqual({
			'aria-expanded': 'false',
			id: 'a',
			role: 'button',
			tabindex: 0,
			'aria-disabled': undefined,
		});
		expect(headProps({ ...props, disabled: true })).toMatchObject({
			tabindex: -1,
			'aria-disabled': 'true',
		});
	});

	it('keeps an attachment the toggle hands on under its symbol', () => {
		const key = Symbol('attachment');
		expect(headProps({ type: 'button', [key]: 'attach' })[key as never]).toBe('attach');
	});
});
