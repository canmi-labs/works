/**
 * Whether the page has hydrated and the cache kept on disk was read back, before which a live facet
 * shows nothing, so the first paint in the browser matches the server's. Read as state.
 */

const gate = $state({ hydrated: false, restored: false });

let opened: () => void = () => {};
/** Settles once both hold, when a live facet first reads the cache and asks behind it. */
export const opening = new Promise<void>((resolve) => {
	opened = resolve;
});

/** What runs once both hold, the held reload lifted, as the app's api sets it. */
let onOpen: () => void = () => {};

/** Runs `then` once the gate opens, or at once where it is open. */
export function whenOpen(then: () => void): void {
	onOpen = then;
	if (gate.hydrated && gate.restored) then();
}

const check = () => {
	if (!gate.hydrated || !gate.restored) return;
	opened();
	onOpen();
};

/** Whether the page has hydrated, before which a live facet asks nothing. */
export const isHydrated = (): boolean => gate.hydrated;
/** Whether a live facet may show the cache, read where the page draws so it moves with it. */
export const isOpen = (): boolean => gate.hydrated && gate.restored;

/** Called once the page has hydrated, by the root layout. */
export function hydratedNow(): void {
	gate.hydrated = true;
	check();
}

/** Called once the cache on disk was read back, or found to hold nothing for this reader. */
export function restoredNow(): void {
	gate.restored = true;
	check();
}
