/** The commands under way, which ./loading-bar.svelte waits on as it waits on a page's facets. */
let sending = $state(0);

/** Whether any command is under way. */
export const waiting = () => sending > 0;

/** Runs `act`, counted as under way until it settles, whatever it came to. */
export async function waitedOn<T>(act: () => Promise<T>): Promise<T> {
	sending += 1;
	try {
		return await act();
	} finally {
		sending -= 1;
	}
}
