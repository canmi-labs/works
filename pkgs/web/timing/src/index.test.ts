import { describe, expect, it } from 'vitest';
import { serverTimed, stepsOf, timed, timingLine } from './index';

describe('timingLine', () => {
	it('writes each step as its name, its duration and what it was', () => {
		expect(
			timingLine([
				['session', 12.345],
				['facet', 3, 'profile'],
			]),
		).toBe('session;dur=12.3, facet;dur=3.0;desc="profile"');
	});

	it('escapes a quote or a backslash in what a step was', () => {
		expect(timingLine([['kept', 1, 'a "b" \\c']])).toBe('kept;dur=1.0;desc="a \\"b\\" \\\\c"');
	});
});

describe('timed', () => {
	it('keeps each step on the event it answers, in order, the answer passed through', async () => {
		const event = {};
		expect(await timed(event, 'session', async () => 'person')).toBe('person');
		await timed(
			event,
			'facet',
			async () => ({ name: 'profile' }),
			(done) => done.name,
		);
		expect(stepsOf(event).map(([name, , said]) => [name, said])).toEqual([
			['session', undefined],
			['facet', 'profile'],
		]);
		expect(stepsOf({})).toEqual([]);
	});

	it('keeps every copy of one event to one list, by the locals they share', async () => {
		const locals = {};
		await timed({ locals }, 'session', async () => undefined);
		await timed({ locals, traced: true }, 'issuer', async () => undefined);
		expect(stepsOf({ locals }).map(([name]) => name)).toEqual(['session', 'issuer']);
	});

	it('keeps a step that failed and lets its failure through', async () => {
		const event = {};
		const failing = timed(event, 'epoch', async () => {
			throw new Error('down');
		});
		await expect(failing).rejects.toThrow('down');
		expect(stepsOf(event).map(([name]) => name)).toEqual(['epoch']);
	});
});

describe('serverTimed', () => {
	it('says every step and the whole on the answer', async () => {
		const event = {};
		const resolve = async () => {
			await timed(event, 'session', async () => undefined);
			return new Response('ok');
		};
		const answer = await serverTimed({ event, resolve } as never);
		expect(answer.headers.get('server-timing')).toMatch(/^session;dur=[\d.]+, total;dur=[\d.]+$/);
	});

	it('copies an answer whose headers cannot be set', async () => {
		const fetched = Response.redirect('https://example.com/', 302);
		const answer = await serverTimed({ event: {}, resolve: async () => fetched } as never);
		expect(answer.status).toBe(302);
		expect(answer.headers.get('server-timing')).toMatch(/^total;dur=/);
	});
});
