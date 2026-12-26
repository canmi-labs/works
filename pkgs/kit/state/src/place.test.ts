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

	it('reads a named group by more than one segment, and stands any other first segment apart', () => {
		const nested = ['settings/account', 'settings/preferences'];
		const home = ['organizations', 'settings'];
		const of = (address: string) => levelOf(at(address), nested, home);
		expect(of('https://ada.example.com/settings/account/security')).toBe(
			'ada.example.com/settings/account',
		);
		expect(of('https://ada.example.com/settings/preferences')).toBe(
			'ada.example.com/settings/preferences',
		);
		expect(of('https://ada.example.com/organizations/new')).toBe('ada.example.com');
		expect(of('https://ada.example.com/')).toBe('ada.example.com');
		expect(of('https://ada.example.com/acme/shared/dns')).toBe('ada.example.com/acme');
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

	it('reckons a level of its own under a segment home does not name, as levelOf does', () => {
		const kept = places(record('state', []), ['settings/account'], ['settings']);
		const stored = new Map<string, string>();
		const storage = {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => void stored.set(key, value),
		};
		const tab = { name: '' };
		const document = { documentElement: { setAttribute: () => {} } };
		const performance = { getEntriesByType: () => [{ type: 'navigate' }] };
		const run = new Function(
			'window',
			'location',
			'sessionStorage',
			'document',
			'performance',
			kept.holdScript,
		);
		for (const address of [
			'https://ada.example.com/acme/apps',
			'https://ada.example.com/settings/account/security',
			'https://ada.example.com/settings/connections',
		]) {
			const url = new URL(address);
			run(tab, url, storage, document, performance);
			expect(tab.name, address).toBe(
				`console-level:${levelOf(url, ['settings/account'], ['settings'])}`,
			);
		}
	});

	it('forgets them arriving from another level', () => {
		const { place } = hold('https://example.com/account/security', 'console-level:example.com');
		expect(place).toBeUndefined();
	});
});

describe('the head script beside SvelteKit', () => {
	/** Runs `holdScript` on a reload whose SvelteKit record holds `info`, answering what it left. */
	function hold(info: Record<string, unknown>) {
		const kept = places(record('state', []), named);
		const stored = new Map<string, string>([['sveltekit:history-info', JSON.stringify(info)]]);
		const storage = {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => void stored.set(key, value),
		};
		const listened = new Map<string, () => void>();
		const window: Record<string, unknown> = {
			name: '',
			addEventListener: (kind: string, run: () => void) => listened.set(kind, run),
		};
		const history = {
			state: { 'sveltekit:metadata': { historyIndex: 7 } },
			scrollRestoration: 'auto',
		};
		const document = { documentElement: { setAttribute: () => {} } };
		const performance = { getEntriesByType: () => [{ type: 'reload' }] };
		const run = new Function(
			'window',
			'location',
			'sessionStorage',
			'document',
			'performance',
			'history',
			kept.holdScript,
		);
		run(window, new URL('https://example.com/overview'), storage, document, performance, history);
		const left = JSON.parse(stored.get('sveltekit:history-info') ?? '{}');
		return { left, history, window, listened };
	}

	it('leaves the offset to it alone, the browser and SvelteKit setting none of their own', () => {
		const { left, history } = hold({
			7: { scroll: { x: 0, y: 900 }, resetIndex: 7 },
			6: { scroll: { x: 0, y: 40 }, resetIndex: 6 },
		});
		expect(history.scrollRestoration).toBe('manual');
		expect(left).toEqual({ 7: { resetIndex: 7 }, 6: { scroll: { x: 0, y: 40 }, resetIndex: 6 } });
	});

	it('marks a reader who moves the page before the app arrives', () => {
		const { window, listened } = hold({});
		expect([...listened.keys()].sort()).toEqual(['keydown', 'pointerdown', 'touchstart', 'wheel']);
		expect(window.__placeMovedEarly).toBeUndefined();
		listened.get('touchstart')?.();
		expect(window.__placeMovedEarly).toBe(true);
	});
});
