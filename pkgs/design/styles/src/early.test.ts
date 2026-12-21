// The head's script tells CSS the reader's kept flags and table orders before the first frame.
import { describe, expect, it } from 'vitest';
import { earlyScript } from './early.ts';

/** The rules the script writes for a record holding `state`, none where it writes none. */
function rulesFor(state: Record<string, unknown>): string | undefined {
	const written: string[] = [];
	const asked: string[] = [];
	const localStorage = {
		getItem: (key: string) => (asked.push(key), JSON.stringify(state)),
	};
	const document = {
		createElement: () => ({ textContent: '' }),
		head: { appendChild: (node: { textContent: string }) => written.push(node.textContent) },
	};
	new Function('localStorage', 'document', earlyScript('state'))(localStorage, document);
	expect(asked).toEqual(['state']);
	return written[0];
}

describe("the head's script", () => {
	it('orders a kept table by its column rank and marks its head, ascending or descending', () => {
		expect(rulesFor({ 'sort.domains': 'expires.down' })).toBe(
			'[data-table="domains"]:not([data-settled]) [data-row]{order:var(--d-expires)}' +
				'[data-table="domains"]:not([data-settled]) [data-sorts~="expires"]' +
				'{--sorted: ;--sorted-down: ;}',
		);
		expect(rulesFor({ 'sort.domains': 'name.up' })).toBe(
			'[data-table="domains"]:not([data-settled]) [data-row]{order:var(--o-name)}' +
				'[data-table="domains"]:not([data-settled]) [data-sorts~="name"]{--sorted: ;--sorted-up: ;}',
		);
	});

	it('reads a table and a column named in words joined by hyphens', () => {
		expect(rulesFor({ 'sort.zone-records': 'time-to-live.down' })).toBe(
			'[data-table="zone-records"]:not([data-settled]) [data-row]{order:var(--d-time-to-live)}' +
				'[data-table="zone-records"]:not([data-settled]) [data-sorts~="time-to-live"]' +
				'{--sorted: ;--sorted-down: ;}',
		);
	});

	it('writes nothing for an order it cannot read, so no kept value closes a selector', () => {
		expect(rulesFor({ 'sort.domains': 'name"]{x' })).toBeUndefined();
		expect(rulesFor({ 'sort.do"mains': 'name.up' })).toBeUndefined();
		expect(rulesFor({ 'sort.domains': 3 })).toBeUndefined();
	});

	it('tells a true flag as kept and a false one as shut, beside an order', () => {
		expect(rulesFor({ 'sort.domains': 'name.up', fold: true, 'zone"\\x': false })).toBe(
			'[data-table="domains"]:not([data-settled]) [data-row]{order:var(--o-name)}' +
				'[data-table="domains"]:not([data-settled]) [data-sorts~="name"]{--sorted: ;--sorted-up: ;}' +
				'[data-kept="fold"]:not([data-settled]){--kept: ;}' +
				'[data-kept="zonex"]:not([data-settled]){--shut:none;--shut-turn:none;}',
		);
	});

	it('writes nothing for a record holding none of it', () => {
		expect(rulesFor({ 'sign-in.provider': 'GitHubOAuth', count: 3 })).toBeUndefined();
	});
});
