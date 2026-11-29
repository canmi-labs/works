/**
 * Whether every corner is the squircle, kept as `squircle` in the `switches` cookie on the domain
 * and marked on the root as `data-corners` before the first frame. The console's docs/design.md.
 */
import { preference } from '../../state/src/kept.svelte.ts';

/** Marks the root before the first frame where the switches hold the squircle turned off. */
export function cornersScript(): string {
	return (
		'(function(){if(/(?:^|;\\s*)switches=(?:[^;]*&)?squircle=off(?:[&;]|$)/' +
		'.test(document.cookie))document.documentElement.setAttribute("data-corners","round")})()'
	);
}

/** Whether every corner is the squircle, the default, the switch holding `off` while not. */
export const squircle = preference<boolean>({
	cookie: 'switches',
	field: 'squircle',
	read: (raw) => raw !== 'off',
	write: (on) => (on ? undefined : 'off'),
	apply(on) {
		if (on) document.documentElement.removeAttribute('data-corners');
		else document.documentElement.setAttribute('data-corners', 'round');
	},
});

/** Whether corners are the squircle, as memory holds it. */
export const squircled = (): boolean => squircle.current;

/** Keeps the choice on `domain` and marks the page by it at once. */
export function saveCorners(on: boolean, domain: string | undefined): void {
	squircle.set(on, domain);
}

/** Corners as a first visit has them. */
export function resetCorners(domain: string | undefined): void {
	saveCorners(true, domain);
}
