// A page's level, its host and on the domain the sidebar's group it stands in.
import { describe, expect, it } from 'vitest';
import { levelOf, places } from './place.ts';
import { record } from '../../behavior/src/state.ts';

const named = ['connections', 'account', 'preferences'];

const at = (address: string) => new URL(address);

describe('levelOf', () => {
	it('parts the domain by its named groups, the unnamed one its host alone', () => {
		expect(levelOf(at('https://example.com/connections/delegations'), named)).toBe(
			'example.com/connections',
		);
		expect(levelOf(at('https://example.com/account/security'), named)).toBe('example.com/account');
		expect(levelOf(at('https://example.com/preferences/region'), named)).toBe(
			'example.com/preferences',
		);
		expect(levelOf(at('https://example.com/overview'), named)).toBe('example.com');
		expect(levelOf(at('https://example.com/organizations/new'), named)).toBe('example.com');
	});

	it('keeps an organization host one level', () => {
		expect(levelOf(at('https://acme.example.com/settings'), named)).toBe('acme.example.com');
	});
});

describe('the head script', () => {
	/** Runs `holdScript` at `address` with `name` as the tab's mark, answering what it left. */
	function hold(address: string, name: string) {
		const kept = places(record('state', []), named);
		const stored = new Map<string, string>();
		const storage = {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => void stored.set(key, value),
		};
		kept.keepPlace(storage, '/account/security', { top: 120, height: 900 });
		const tab = { name };
		const marked: string[] = [];
		const document = { documentElement: { setAttribute: (key: string) => marked.push(key) } };
		const performance = { getEntriesByType: () => [{ type: 'reload' }] };
		const run = new Function(
			'window',
			'location',
			'sessionStorage',
			'document',
			'performance',
			kept.holdScript,
		);
		run(tab, new URL(address), storage, document, performance);
		return { name: tab.name, place: kept.placeOf(storage, '/account/security'), marked };
	}

	it('keeps the places of a reload, reckoning its level as levelOf does', () => {
		const address = 'https://example.com/account/security';
		const { name, place, marked } = hold(
			address,
			`console-level:${levelOf(new URL(address), named)}`,
		);
		expect(place).toEqual({ top: 120, height: 900 });
		expect(name).toBe('console-level:example.com/account');
		expect(marked).toEqual(['data-placing']);
	});

	it('forgets them arriving from another level', () => {
		const { place } = hold('https://example.com/account/security', 'console-level:example.com');
		expect(place).toBeUndefined();
	});
});
