import { afterEach, expect, it, vi } from 'vitest';

const feedback = vi.hoisted(() => ({ openReport: vi.fn() }));
vi.mock('./feedback.ts', () => feedback);

afterEach(() => {
	vi.unstubAllEnvs();
	vi.clearAllMocks();
});

it('opens the dialog in the browser', async () => {
	vi.stubEnv('SSR', false);
	const { report } = await import('./report.ts');
	await report();
	expect(feedback.openReport).toHaveBeenCalledOnce();
});

it('opens nothing on the server, where the dialog cannot load', async () => {
	vi.stubEnv('SSR', true);
	const { report } = await import('./report.ts');
	await report();
	expect(feedback.openReport).not.toHaveBeenCalled();
});
