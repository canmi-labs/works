/**
 * What every report control calls, Sentry's dialog and nothing else. Mail is the address written
 * beside it, never where a report goes when the dialog does not open.
 */
export async function report(): Promise<void> {
	// Read as a constant, so the Worker's bundle drops the dialog, whose imports it lacks there.
	if (!import.meta.env.SSR) {
		const { openReport } = await import('./feedback.ts');
		await openReport();
	}
}
