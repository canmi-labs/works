import { describe, expect, it } from 'vitest';
import CATALOG from '../codes.json' with { type: 'json' };
import FIXTURES from './fixtures.json' with { type: 'json' };
import { envelope, wire } from './index.ts';

/** A table of an app's own, as the console's is. */
const TABLE = {
	invalid_label: 'This label cannot be used',
	invalid_role: 'Only owners can do this',
	no_such_route: 'No route for this path',
	service_unavailable: 'The service could not answer this now',
} as const;
const answers = envelope(TABLE, { acronyms: ['JSON'] });

describe('the platform catalog', () => {
	it('names every code in lowercase with underscores', () => {
		for (const code of Object.keys(CATALOG)) expect(code).toMatch(/^[a-z]+(_[a-z]+)*$/);
	});

	// See spec/response/envelope.md, "Every answer is one envelope", for how a message reads.
	it('gives every code one line of English that opens with a capital and ends without a stop', () => {
		for (const [code, message] of Object.entries(CATALOG)) {
			expect(message, code).toMatch(/^[A-Z][\x20-\x7e]*[^.\s]$/);
		}
	});
});

describe('the envelope', () => {
	it('is the shape both languages read', () => {
		const fixture = envelope({ no_such_route: 'No route answers this path' });
		expect(fixture.unwrap(FIXTURES.success, 'fixture')).toEqual({ count: 3 });
		expect(fixture.errorBody('no_such_route')).toEqual(FIXTURES.failure);
		expect(() => fixture.unwrap(FIXTURES.failure, 'fixture')).toThrow(
			'fixture answered no_such_route: No route answers this path',
		);
		const label = envelope({ invalid_label: 'This label cannot be used' });
		expect(label.errorBody('invalid_label', 'This label is taken', { heldBy: 'acme' })).toEqual(
			FIXTURES.carrying,
		);
	});

	it('takes a table of the three forms alone', () => {
		// @ts-expect-error a code in none of the three forms
		expect(envelope({ forbidden_field: 'Not written here' }).codes).toBeDefined();
	});
});

describe('failure', () => {
	it('answers the code with its own message, uncached', async () => {
		const response = answers.failure(404, 'no_such_route');
		expect(response.status).toBe(404);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual({
			status: 'error',
			code: 'no_such_route',
			message: 'No route for this path',
		});
	});

	it('answers a more exact message, and what the refusal carries in snake_case', async () => {
		const response = answers.failure(400, 'invalid_label', 'This label is reserved.', {
			heldBy: 'acme',
		});
		expect(await response.json()).toEqual({
			status: 'error',
			code: 'invalid_label',
			message: 'This label is reserved.',
			data: { held_by: 'acme' },
		});
	});
});

describe('success', () => {
	it('answers the data in the envelope with 200, uncached, its keys in snake_case', async () => {
		const response = answers.success([{ signedInAt: 1, user: { displayName: 'Example' } }]);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual({
			status: 'success',
			data: [{ signed_in_at: 1, user: { display_name: 'Example' } }],
		});
	});

	it('answers an empty object as data', async () => {
		expect(await answers.success({}).json()).toEqual({ status: 'success', data: {} });
	});
});

describe('the wire', () => {
	const { camelKeys, camelOf, snakeKeys, snakeOf } = wire(['JSON']);

	it('turns a key to snake_case and back', () => {
		expect(snakeOf('signedInAt')).toBe('signed_in_at');
		expect(camelOf('signed_in_at')).toBe('signedInAt');
		expect(snakeOf('id')).toBe('id');
	});

	it('turns a listed acronym as one word, back in capitals', () => {
		expect(snakeOf('clientDataJSON')).toBe('client_data_json');
		expect(camelOf('client_data_json')).toBe('clientDataJSON');
		expect(snakeOf('JSONValue')).toBe('_json_value');
		expect(camelOf('_json_value')).toBe('JSONValue');
		expect(snakeOf('pageURL')).toBe('page_u_r_l');
	});

	it('renames the keys of nested objects and of objects in arrays', () => {
		const code = { userName: 'Example', addedAt: 1, accounts: [{ usedAt: null, name: 'x' }] };
		const sent = { user_name: 'Example', added_at: 1, accounts: [{ used_at: null, name: 'x' }] };
		expect(snakeKeys(code)).toEqual(sent);
		expect(camelKeys(sent)).toEqual(code);
	});

	it('leaves every value as it is, a string shaped like a key too', () => {
		const values = ['signedInAt', 'signed_in_at', 0, 1.5, true, null, [null, 'aB', 2]];
		for (const value of values) {
			expect(snakeKeys(value)).toEqual(value);
			expect(camelKeys(value)).toEqual(value);
		}
	});

	it('leaves an object other than a plain one whole', () => {
		const moment = new Date(0);
		expect((snakeKeys({ atMoment: moment }) as { at_moment: Date }).at_moment).toBe(moment);
	});

	it('turns an acronym letter by letter where none is listed', () => {
		expect(wire().snakeOf('clientDataJSON')).toBe('client_data_j_s_o_n');
	});
});

describe('unwrap', () => {
	it('reads the data in camelCase', () => {
		expect(answers.unwrap({ status: 'success', data: { signed_in_at: 1 } }, 'sessions')).toEqual({
			signedInAt: 1,
		});
	});

	it('throws a refusal with its code and message', () => {
		expect(() =>
			answers.unwrap({ status: 'error', code: 'invalid_role', message: 'Only owners' }, 'icon'),
		).toThrow('icon answered invalid_role: Only owners');
	});

	it('throws on something that is not an envelope, and on an unknown status', () => {
		for (const body of [null, 'text', 3, { data: 1 }]) {
			expect(() => answers.unwrap(body, 'label')).toThrow(
				'label answered something that is not an API response',
			);
		}
		expect(() => answers.unwrap({ status: 'maybe' }, 'label')).toThrow(
			'label answered an unknown status',
		);
	});
});
