// An app's calls made from its registries: asked by a load, sent from a page, handed on live.
import { envelope } from '@canmi/response';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ browser: false, dev: true }));
vi.mock('$app/env', () => env);
const navigation = vi.hoisted(() => ({ invalidate: vi.fn(async () => {}) }));
vi.mock('$app/navigation', () => navigation);

const { createApi, CANCELLED, client } = await import('./index.ts');
type Facets = import('../../api/src/contract.ts').Facets;
type Commands = import('../../api/src/contract.ts').Commands;

const FACETS = {
	profile: {
		revision: 1,
		source: 'database',
		fresh: 60_000,
		persist: true,
		parameters: v.object({}),
		answer: v.object({ displayName: v.string() }),
	},
	usage: {
		revision: 1,
		source: 'live',
		fresh: 1000,
		persist: true,
		parameters: v.object({ zoneId: v.string() }),
		answer: v.object({ bytesIn: v.number() }),
	},
} as const satisfies Facets;

const COMMANDS = {
	'profile.rename': {
		revision: 1,
		touches: ['profile'],
		parameters: v.object({ displayName: v.string() }),
		answer: v.object({ displayName: v.string() }),
	},
	'key.remove': {
		revision: 1,
		proved: true,
		touches: [],
		parameters: v.object({ keyId: v.string() }),
		answer: v.object({}),
	},
} as const satisfies Commands;

const answers = envelope({
	invalid_label: 'This label cannot be used',
	no_such_proof: 'Prove it is you first',
	service_unavailable: 'The service could not answer this now',
});
const prove = vi.fn(async () => true);
const api = createApi({
	facets: FACETS,
	commands: COMMANDS,
	envelope: answers,
	cacheKey: 'cache',
	unreachable: 'The service could not be reached.',
	prove,
});

/** A load's event over `answer`, its marks kept. */
function loadOver(answer: (address: string) => unknown) {
	const marks: string[] = [];
	const asked: string[] = [];
	const fetch = vi.fn(async (address: string) => {
		asked.push(address);
		return Response.json(answer(address));
	}) as unknown as typeof globalThis.fetch;
	return { event: { fetch, depends: (...keys: string[]) => marks.push(...keys) }, marks, asked };
}

beforeEach(() => {
	env.browser = false;
	client.clear();
	navigation.invalidate.mockClear();
	prove.mockClear();
	vi.unstubAllGlobals();
});

describe('asked', () => {
	it('asks on the server through the load’s own fetch, its answer in camelCase, the load marked', async () => {
		const { event, marks, asked } = loadOver(() => ({
			status: 'success',
			data: { display_name: 'Ada' },
		}));
		const answer = await api.asked(event, 'profile', {});
		expect(answer).toEqual({ ok: true, data: { displayName: 'Ada' } });
		expect(asked).toEqual(['/api/profile']);
		expect(marks).toEqual(['api:profile']);
	});

	it('answers a refusal with its code and words, and a lost read in the app’s words', async () => {
		const refused = loadOver(() => ({ status: 'error', code: 'invalid_label', message: 'No' }));
		expect(await api.asked(refused.event, 'profile', {})).toEqual({
			ok: false,
			code: 'invalid_label',
			message: 'No',
		});
		const lost = loadOver(() => 'not json at all');
		lost.event.fetch = vi.fn(async () => {
			throw new Error('offline');
		});
		expect(await api.asked(lost.event, 'profile', {})).toEqual({
			ok: false,
			code: 'service_unavailable',
			message: 'The service could not be reached.',
		});
	});

	it('puts a live facet’s parameters in the query, in snake_case', () => {
		expect(api.addressFor('usage', { zoneId: 'z1' })).toBe('/api/usage?zone_id=z1');
	});
});

describe('send', () => {
	/** Global fetch answering each send with the next of `bodies`, what was sent kept. */
	function sending(...bodies: unknown[]) {
		const sent: { address: string; body: unknown }[] = [];
		vi.stubGlobal(
			'fetch',
			vi.fn(async (address: string, init: RequestInit) => {
				sent.push({ address, body: JSON.parse(String(init.body)) });
				return Response.json(bodies.shift());
			}),
		);
		return sent;
	}

	it('sends in snake_case, answers in camelCase, and drops what it touched', async () => {
		client.setQueryData(['profile', '', {}], { displayName: 'Old' });
		const sent = sending({ status: 'success', data: { display_name: 'Ada' } });
		const answer = await api.send('profile.rename', { displayName: 'Ada' });
		expect(answer).toEqual({ ok: true, data: { displayName: 'Ada' } });
		expect(sent).toEqual([{ address: '/api/profile.rename', body: { display_name: 'Ada' } }]);
		expect(client.getQueryData(['profile', '', {}])).toBeUndefined();
		expect(navigation.invalidate).toHaveBeenCalledWith('api:profile');
	});

	it('answers a refusal with what it carries, in camelCase', async () => {
		sending({ status: 'error', code: 'invalid_label', message: 'Taken', data: { held_by: 'x' } });
		expect(await api.send('profile.rename', { displayName: 'Ada' })).toEqual({
			ok: false,
			code: 'invalid_label',
			message: 'Taken',
			data: { heldBy: 'x' },
		});
	});

	it('asks a proof where a command asking one is refused for it, and sends again once proved', async () => {
		const unproved = { status: 'error', code: 'no_such_proof', message: 'Prove it is you first' };
		const sent = sending(unproved, { status: 'success', data: {} });
		expect(await api.send('key.remove', { keyId: 'k' })).toEqual({ ok: true, data: {} });
		expect(prove).toHaveBeenCalledTimes(1);
		expect(sent).toHaveLength(2);
		sending(unproved);
		prove.mockResolvedValueOnce(false);
		expect(await api.send('key.remove', { keyId: 'k' })).toEqual({
			ok: false,
			code: 'no_such_proof',
			message: CANCELLED,
			cancelled: true,
		});
	});

	it('asks no proof for a command that does not ask one', async () => {
		sending({ status: 'error', code: 'no_such_proof', message: 'Prove it is you first' });
		const answer = await api.send('profile.rename', { displayName: 'Ada' });
		expect(answer.ok).toBe(false);
		expect(prove).not.toHaveBeenCalled();
	});
});

describe('scope', () => {
	const scopedApi = createApi({
		facets: FACETS,
		commands: COMMANDS,
		envelope: answers,
		cacheKey: 'cache',
		scope: { parameter: 'organization', of: (path) => path.split('/')[1] || undefined },
	});

	it('asks a page under the scope its path names, cached apart from another scope', async () => {
		const { event, asked } = loadOver(() => ({ status: 'success', data: { bytes_in: 1 } }));
		const at = new URL('https://example.com/acme/dns');
		const scoped = { ...event, url: at, untrack: <T>(read: () => T) => read() };
		await scopedApi.asked(scoped, 'profile', {});
		expect(asked).toEqual(['/api/profile?organization=acme']);
		expect(scopedApi.addressFor('usage', { zoneId: 'z' }, 'acme')).toBe(
			'/api/usage?zone_id=z&organization=acme',
		);
	});

	it('sends from the page open under its scope, and leaves another scope’s answers', async () => {
		vi.stubGlobal('location', { pathname: '/acme/settings' });
		const sent: string[] = [];
		vi.stubGlobal(
			'fetch',
			vi.fn(async (address: string) => {
				sent.push(address);
				return Response.json({ status: 'success', data: { display_name: 'Ada' } });
			}),
		);
		client.setQueryData(['profile', 'beta', {}], { displayName: 'Beta' });
		client.setQueryData(['profile', 'acme', {}], { displayName: 'Old' });
		await scopedApi.send('profile.rename', { displayName: 'Ada' });
		expect(sent).toEqual(['/api/profile.rename?organization=acme']);
		expect(client.getQueryData(['profile', 'acme', {}])).toBeUndefined();
		expect(client.getQueryData(['profile', 'beta', {}])).toEqual({ displayName: 'Beta' });
		vi.unstubAllGlobals();
	});
});

describe('live', () => {
	it('draws on the server the answer it kept, cached, and waiting where it kept none', async () => {
		const kept = loadOver(() => [{ at: 5, data: { bytes_in: 3 } }]);
		const reading = await api.live(kept.event, 'usage', { zoneId: 'z1' });
		expect(reading).toEqual({ state: 'cached', data: { bytesIn: 3 }, refusal: undefined });
		expect(kept.asked[0]).toMatch(/^\/api\/kept\?asks=/);
		expect(kept.marks).toEqual(['api:usage']);
		const none = loadOver(() => [null]);
		expect((await api.live(none.event, 'usage', { zoneId: 'z1' })).state).toBe('waiting');
	});

	it('reads every live part a load asks at once, in one request', async () => {
		const kept = loadOver(() => [null, null]);
		await Promise.all([
			api.live(kept.event, 'usage', { zoneId: 'a' }),
			api.live(kept.event, 'usage', { zoneId: 'b' }),
		]);
		expect(kept.asked).toHaveLength(1);
	});
});

describe('outdated', () => {
	const gone = { status: 'error', code: 'no_such_route', message: 'No such route.' };
	/** An api telling `outdated`, apart from the one the other tests share. */
	const older = (outdated: () => void) =>
		createApi({
			facets: FACETS,
			commands: COMMANDS,
			envelope: answers,
			cacheKey: 'older',
			outdated,
		});

	it('is told once where a call’s address is gone from the server, whichever call met it', async () => {
		const outdated = vi.fn();
		const api = older(outdated);
		const { event } = loadOver(() => gone);
		expect(await api.asked(event, 'profile', {})).toMatchObject({ code: 'no_such_route' });
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Response.json(gone)),
		);
		expect(await api.send('profile.rename', { displayName: 'Ada' })).toMatchObject({
			code: 'no_such_route',
		});
		expect(outdated).toHaveBeenCalledTimes(1);
	});

	it('is not told for any other refusal', async () => {
		const outdated = vi.fn();
		const { event } = loadOver(() => ({ status: 'error', code: 'invalid_label', message: 'No' }));
		await older(outdated).asked(event, 'profile', {});
		expect(outdated).not.toHaveBeenCalled();
	});
});
