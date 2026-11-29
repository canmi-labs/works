// The glue reading the request's cookies off the page and handing kept the app's records.
import { expect, it, vi } from 'vitest';

/** What the root layout's server load handed the page, for a page drawn on the server. */
const request = vi.hoisted(() => ({ data: {} as { cookies?: Record<string, string> } }));
vi.mock('$app/state', () => ({ page: request }));
const { record } = await import('@canmi/kit/behavior/state');
const { keptTab, preference } = await import('@canmi/kit/state/kept');
const { wireSeams } = await import('./index.ts');

it('reads the request at each read, not as it is wired, and keeps the tab record given', () => {
	const tab = record('state', []);
	wireSeams({ reader: record('state', []), tab });
	const kept = preference<boolean>({ cookie: 'switches', read: (raw) => raw === 'on' });
	expect(kept.current).toBe(false);
	request.data = { cookies: { switches: 'on' } };
	expect(kept.current).toBe(true);
	expect(keptTab()).toBe(tab);
});
