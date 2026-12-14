// The server's half of the calls: an address dispatched, what it takes checked, and how it refuses.
import { envelope } from '@canmi/response';
import { Hono } from 'hono';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ DEV: true }));
vi.mock('esm-env', () => env);
const { refuse, route } = await import('./server.ts');
const { addressOf } = await import('./contract.ts');
type Called = import('./server.ts').Called;
type Readers<T extends Record<string, import('./contract.ts').Contract>> =
	import('./server.ts').Readers<T, Asked>;
/** Who asked, as the test's app reads them. */
type Asked = { person: string | undefined; called: Called };

const answers = envelope({
	no_such_route: 'No such route.',
	invalid_origin: 'Sent from elsewhere.',
	invalid_session: 'Sign in first.',
	invalid_body: 'The body was not understood.',
	invalid_parameters: 'The parameters were not understood.',
	no_such_name: 'No such name.',
});

const FACETS = {
	'label.check': {
		revision: 1,
		open: true,
		parameters: v.object({ typedName: v.pipe(v.string(), v.minLength(1)) }),
		answer: v.object({ taken: v.boolean() }),
	},
	profile: { revision: 1, parameters: v.object({}), answer: v.object({ name: v.string() }) },
};
const COMMANDS = {
	'profile.rename': {
		revision: 1,
		parameters: v.object({ newName: v.pipe(v.string(), v.minLength(1, 'Name it.')) }),
		answer: v.object({ name: v.string() }),
	},
};

const FACET_READERS: Readers<typeof FACETS> = {
	'label.check': async (_context, { typedName }) => ({ taken: typedName === 'taken' }),
	profile: async ({ person }) => ({ name: person ?? '' }),
};

const COMMAND_READERS: Readers<typeof COMMANDS> = {
	'profile.rename': async ({ called }, { newName }) => {
		if (newName === 'nobody') refuse(404, 'no_such_name');
		called.setCookie(`renamed=${newName}; Path=/`);
		return { name: newName };
	},
};

/** An app answering as `person`, none where signed out. */
function appFor(person: string | undefined) {
	const app = new Hono();
	route(app, {
		facets: FACETS,
		commands: COMMANDS,
		envelope: answers,
		contextOf: (_c, called): Asked => ({ person, called }),
		signedIn: (context) => context.person !== undefined,
		readers: { facets: FACET_READERS, commands: COMMAND_READERS },
	});
	return app;
}

const ORIGIN = 'https://example.com';
const ask = (app: Hono, path: string) => app.request(`${ORIGIN}/api/${path}`);
const send = (app: Hono, path: string, body: unknown, origin = ORIGIN) =>
	app.request(`${ORIGIN}/api/${path}`, {
		method: 'POST',
		headers: { origin, 'content-type': 'application/json' },
		body: JSON.stringify(body),
	});

describe('route', () => {
	it('answers a facet by its address, its query read in camelCase', async () => {
		const answered = await ask(appFor(undefined), 'label.check?typed_name=taken');
		expect(await answered.json()).toEqual({ status: 'success', data: { taken: true } });
	});

	it('refuses a call it holds no address for, and parameters its schema refuses', async () => {
		expect((await ask(appFor('ada'), 'nothing')).status).toBe(404);
		const refused = await ask(appFor(undefined), 'label.check?typed_name=');
		expect(refused.status).toBe(400);
		expect((await refused.json()).code).toBe('invalid_parameters');
	});

	it('answers a contract that is not open to someone signed in alone', async () => {
		expect((await ask(appFor(undefined), 'profile')).status).toBe(401);
		expect(await (await ask(appFor('ada'), 'profile')).json()).toEqual({
			status: 'success',
			data: { name: 'ada' },
		});
	});

	it('takes a command only from its own origin, its body read in camelCase', async () => {
		const elsewhere = await send(appFor('ada'), 'profile.rename', {}, 'https://elsewhere.test');
		expect(elsewhere.status).toBe(403);
		const sent = await send(appFor('ada'), 'profile.rename', { new_name: 'grace' });
		expect(await sent.json()).toEqual({ status: 'success', data: { name: 'grace' } });
		expect(sent.headers.get('set-cookie')).toBe('renamed=grace; Path=/');
	});

	it('answers a body its schema refuses with the schema words, and a refusal in its code', async () => {
		const unnamed = await send(appFor('ada'), 'profile.rename', { new_name: '' });
		expect(await unnamed.json()).toMatchObject({ code: 'invalid_body', message: 'Name it.' });
		const nobody = await send(appFor('ada'), 'profile.rename', { new_name: 'nobody' });
		expect(nobody.status).toBe(404);
		expect((await nobody.json()).code).toBe('no_such_name');
	});
});

describe('an older page asking a newer server', () => {
	/** A server built with `answer` as label.check's answer, at built addresses. */
	function serverAnswering(answer: v.GenericSchema) {
		const facets = { 'label.check': { ...FACETS['label.check'], answer } };
		const readers: Readers<typeof facets> = {
			'label.check': async () => ({ taken: true, suggestion: 'taken-2' }),
		};
		const app = new Hono();
		route(app, {
			facets,
			commands: {},
			envelope: answers,
			contextOf: (_c, called): Asked => ({ person: undefined, called }),
			signedIn: () => false,
			readers: { facets: readers, commands: {} },
		});
		return app;
	}

	it('is answered where the contract only grew, and refused no_such_route where it broke', async () => {
		env.DEV = false;
		const older = addressOf('label.check', FACETS['label.check']);
		const grown = serverAnswering(
			v.object({ taken: v.boolean(), suggestion: v.optional(v.string()) }),
		);
		expect((await ask(grown, `${older}?typed_name=taken`)).status).toBe(200);
		const broken = serverAnswering(v.object({ taken: v.string() }));
		const refused = await ask(broken, `${older}?typed_name=taken`);
		expect(refused.status).toBe(404);
		expect(await refused.json()).toMatchObject({ code: 'no_such_route' });
		env.DEV = true;
	});
});
