// The stand-ins an app's loop test runs in: answers that change, and loads run again by key.
import { describe, expect, it } from 'vitest';
import { changingFetch, kitStandIn, STEP_CAP } from './loops.ts';

describe('changingFetch', () => {
	it('answers each ask of the API anew and counts it, and nothing else', async () => {
		const { fetch, reads } = changingFetch();
		const first = await (await fetch('/api/person')).json();
		const second = await (await fetch('/api/person')).json();
		await fetch('/elsewhere');
		expect([first.data.read, second.data.read, reads()]).toEqual([1, 2, 2]);
	});
});

describe('kitStandIn', () => {
	it('runs a load again on each key it depends on, and caps a loop', async () => {
		const page = kitStandIn();
		await page.navigate(async (event) => {
			event.depends('api:person');
			await page.invalidate('api:person');
		});
		expect(page.steps).toBe(STEP_CAP + 1);
	});

	it('runs a settled load once', async () => {
		const page = kitStandIn();
		const keys = await page.navigate((event) => event.depends('api:person'));
		expect([page.steps, [...keys]]).toEqual([1, ['api:person']]);
	});
});
