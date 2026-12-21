/** A command sent from the page, on the page's own origin, its answer or its refusal. */
import { invalidate } from '$app/navigation';
import type { ApiResponse, Envelope } from '@canmi/response';
import {
	addressOf,
	NO_SUCH_ROUTE,
	PREFIX,
	type AnswerOf,
	type Answering,
	type CommandContract,
	type CommandNameOf,
	type Commands,
	type Facets,
	type ParametersOf,
	type Touch,
} from '../../api/src/contract.ts';
import { here, type Refused } from './ask.ts';
import { client } from './cache.ts';
import { admits } from './fuse.ts';

/**
 * A command's outcome: what it answered, or the code and the words it was refused in with what the
 * refusal carries, `cancelled` where the person cancelled the proof it asked, said nothing of.
 */
export type Sent<T, K extends string = string> =
	| { ok: true; data: T }
	| { ok: false; code: K; message: string; data?: unknown; cancelled?: true };

/** What a page says of `sent`, its refusal's words, none where it was done or cancelled. */
export const refusalOf = (sent: Sent<unknown>): string | undefined =>
	sent.ok || sent.cancelled ? undefined : sent.message;

/** What a command asking a proof answers where the person cancelled the proof it asked. */
export const CANCELLED = 'Nothing was changed because your identity was not confirmed.';

/** The code a command asking a recent proof is refused with where none was given. */
const UNPROVED = 'no_such_proof';

/** What a sender of commands is made of. */
export interface SendContext<F extends Facets, C extends Commands, K extends string> {
	facets: F;
	commands: C;
	envelope: Envelope<K>;
	lost: Refused<K>;
	/** Asks a proof over the page, true once given, for a command asking a recent one. */
	prove?: () => Promise<boolean>;
	/** Runs a command's send while the page shows it is under way, as the top bar's wait does. */
	waited?: <T>(work: () => Promise<T>) => Promise<T>;
	/** Told where a send is refused `NO_SUCH_ROUTE`, the page older than the server's contract. */
	outdated?: () => void;
	/** The scope a page's path sends under, as the asker reads it. */
	scopeOf: (pathname: string | undefined) => string;
	/** `address` carrying `scope`, as the asker writes it. */
	scoped: (address: string, scope: string) => string;
}

/** The ways a page sends the commands of `context`. */
export function senderOf<F extends Facets, C extends Commands, K extends string>(
	context: SendContext<F, C, K>,
) {
	const { facets, commands, envelope, lost, prove, scopeOf, scoped } = context;
	const waited = context.waited ?? ((work) => work());

	/**
	 * What a command changed, once it is done. A read under way of what it answers or touches is cut
	 * short, so none answered before the change lands after it. What it answers is written in place
	 * and read again by no one. A live facet's answer is read again in place, and any other dropped,
	 * so a page drawn from it reads it again, keeping what it shows until the fresh one is in. A
	 * touch naming parameters moves the answers asked with them alone, and leaves the rest cached.
	 */
	async function forgetTouched(
		command: CommandContract,
		sent: unknown,
		answered: unknown,
		scope = '',
	): Promise<void> {
		const touches: readonly Touch[] =
			typeof command.touches === 'function'
				? (command.touches as (sent: unknown) => readonly Touch[])(sent)
				: command.touches;
		const answering = command.answers as
			| ((sent: unknown, answered: unknown) => readonly Answering[])
			| undefined;
		const touched = new Set<string>();
		for (const { facet, parameters, to } of answering?.(sent, answered) ?? []) {
			const write = to as (cached: unknown) => unknown;
			const filter = { queryKey: parameters ? [facet, scope, parameters] : [facet, scope] };
			await client.cancelQueries(filter);
			client.setQueriesData(filter, (cached) => (cached === undefined ? undefined : write(cached)));
			touched.add(facet);
		}
		await Promise.all(
			touches.map(async (touch) => {
				const [facet, parameters] = typeof touch === 'string' ? [touch] : touch;
				const filter = { queryKey: parameters ? [facet, scope, parameters] : [facet, scope] };
				await client.cancelQueries(filter);
				for (const query of client.getQueryCache().findAll(filter)) {
					if (facets[facet]?.source === 'live') {
						// Marked out of date and kept shown; the reading drawn from it reads it again.
						void client.invalidateQueries({
							queryKey: query.queryKey,
							exact: true,
							refetchType: 'none',
						});
					} else client.getQueryCache().remove(query);
				}
				touched.add(facet);
			}),
		);
		await Promise.all([...touched].map((facet) => invalidate(`api:${facet}`)));
	}

	/** Sends the command `name` once, uncounted. */
	async function posted<N extends CommandNameOf<C>>(
		name: N,
		body: ParametersOf<C[N]>,
	): Promise<Sent<AnswerOf<C[N]>, K>> {
		const scope = scopeOf(here());
		const address = scoped(`${PREFIX}${addressOf(name, commands[name]!)}`, scope);
		if (!admits(address)) return lost;
		try {
			const response = await fetch(address, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(envelope.snakeKeys(body)),
			});
			const answered = (await response.json()) as ApiResponse<AnswerOf<C[N]>, K>;
			if (answered.status === 'success') {
				const data = envelope.camelKeys(answered.data) as AnswerOf<C[N]>;
				await forgetTouched(commands[name]!, body, data, scope);
				return { ok: true, data };
			}
			if (answered.code === NO_SUCH_ROUTE) context.outdated?.();
			const carried =
				answered.data === undefined ? {} : { data: envelope.camelKeys(answered.data) };
			return { ok: false, code: answered.code, message: answered.message, ...carried };
		} catch {
			return lost;
		}
	}

	/**
	 * Sends the command `name`, and where it asks a recent proof and none was given, asks one over
	 * the page and sends it again once proved, answering as if it took that much longer.
	 */
	async function send<N extends CommandNameOf<C>>(
		name: N,
		body: ParametersOf<C[N]>,
	): Promise<Sent<AnswerOf<C[N]>, K>> {
		// The page shows it is under way, so a press is seen to be heard.
		const sent = await waited(() => posted(name, body));
		if (sent.ok || (sent.code as string) !== UNPROVED || !commands[name]!.proved || !prove) {
			return sent;
		}
		if (!(await prove())) {
			return { ok: false, code: sent.code, message: CANCELLED, cancelled: true };
		}
		return waited(() => posted(name, body));
	}

	return { forgetTouched, send };
}
