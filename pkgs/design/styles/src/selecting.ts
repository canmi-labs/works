/**
 * What a person may select, everything but a word the interface repeats, a kind's name, a status, a
 * verb, a count or a heading, which `REPEATED` marks. The rule is spec/design/components.md, "A
 * word the interface repeats is not selectable, and everything else is".
 */
/** The frame's class marking a word the interface repeats, which no drag selects. */
export const REPEATED = 'select-none';

/** Whether a selection a person is making, not collapsed, begins or ends inside `node`. */
export function selectingIn(node: Node, selection: Selection | null = getSelection()): boolean {
	if (!selection || selection.isCollapsed || selection.toString() === '') return false;
	const { anchorNode, focusNode } = selection;
	return (!!anchorNode && node.contains(anchorNode)) || (!!focusNode && node.contains(focusNode));
}

/**
 * A link or a head whose words may be selected: never dragged, so a drag selects, and a click that
 * ends a selection made inside it neither navigates nor toggles. Used as `{@attach selectable}`.
 */
export function selectable(node: HTMLElement): () => void {
	node.draggable = false;
	const held = (event: MouseEvent) => {
		if (!selectingIn(node)) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	node.addEventListener('click', held, { capture: true });
	return () => node.removeEventListener('click', held, { capture: true });
}

/**
 * A toggle's props for a head drawn as no button, its `type` and `disabled` a button's alone left
 * off, standing as a button to a keyboard and to assistive technology.
 */
export function headProps<P extends { type?: unknown; disabled?: unknown }>(props: P) {
	const { type: _type, disabled, ...rest } = props;
	return {
		...rest,
		role: 'button',
		tabindex: disabled ? -1 : 0,
		'aria-disabled': disabled ? ('true' as const) : undefined,
	};
}
