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
	const made: string[] = [];
	const document = {
		getElementById: () => undefined,
		createElement: (tag: string) => (
			made.push(tag),
			{ append: (text: string) => written.push(text) }
		),
		head: { appendChild: () => undefined },
	};
	new Function('localStorage', 'document', earlyScript('state'))(localStorage, document);
	expect(asked).toEqual(['state']);
	expect(made).toEqual(written.length ? ['style'] : []);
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

	it('marks a table its kept chosen rows, their count and a box choosing them all or some', () => {
		const at = '[data-chosen="records.z1"]:not([data-settled])';
		expect(rulesFor({ 'chosen.records.z1': ['a1', 'b2'] })).toBe(
			`${at}{--acting: ;--chosen-count:"2";--chosen-digits:none;}` +
				`${at} [data-choosable="2"]{--chosen-all: ;}` +
				`${at} [data-choosable]:not([data-choosable="2"]){--chosen-some: ;}` +
				`${at} [data-row="a1"],${at} [data-row="b2"]{--chosen: ;}` +
				`${at}:has(:is([data-row="a1"],[data-row="b2"]) [data-chosen-mark]){--chosen-marked: ;}` +
				`${at}:has(:is([data-row="a1"],[data-row="b2"]) [data-chosen-mark="off"])` +
				'{--chosen-off: ;--chosen-on:none;}',
		);
	});

	it('reads a chosen list beside a kept order', () => {
		const written = rulesFor({ 'sort.records': 'name.up', 'chosen.records': ['ok'] });
		expect(written).toContain(
			'[data-table="records"]:not([data-settled]) [data-row]{order:var(--o-name)}',
		);
		expect(written).toContain(
			'[data-chosen="records"]:not([data-settled]) [data-row="ok"]{--chosen: ;}',
		);
	});

	it('passes over a chosen key it cannot read and writes nothing for none chosen', () => {
		expect(rulesFor({ 'chosen.records': ['a"]{x', 'ok'] })).toBe(
			'[data-chosen="records"]:not([data-settled]){--acting: ;--chosen-count:"1";--chosen-digits:none;}' +
				'[data-chosen="records"]:not([data-settled]) [data-choosable="1"]{--chosen-all: ;}' +
				'[data-chosen="records"]:not([data-settled]) [data-choosable]:not([data-choosable="1"])' +
				'{--chosen-some: ;}' +
				'[data-chosen="records"]:not([data-settled]) [data-row="ok"]{--chosen: ;}' +
				'[data-chosen="records"]:not([data-settled]):has(:is([data-row="ok"]) [data-chosen-mark])' +
				'{--chosen-marked: ;}' +
				'[data-chosen="records"]:not([data-settled]):has(:is([data-row="ok"]) [data-chosen-mark="off"])' +
				'{--chosen-off: ;--chosen-on:none;}',
		);
		expect(rulesFor({ 'chosen.records': [] })).toBeUndefined();
		expect(rulesFor({ 'chosen.rec"ords': ['ok'] })).toBeUndefined();
		expect(rulesFor({ 'chosen.records': 'ok' })).toBeUndefined();
	});

	it("adds its rules to the head's early style element where it stands, making none", () => {
		const written: string[] = [];
		const made: string[] = [];
		const early = { append: (text: string) => written.push(text) };
		const document = {
			getElementById: (id: string) => (id === 'early' ? early : undefined),
			createElement: (tag: string) => made.push(tag),
		};
		const localStorage = { getItem: () => JSON.stringify({ fold: true }) };
		new Function('localStorage', 'document', earlyScript('state'))(localStorage, document);
		expect(written).toEqual(['[data-kept="fold"]:not([data-settled]){--kept: ;}']);
		expect(made).toEqual([]);
	});

	it('writes nothing for a record holding none of it', () => {
		expect(rulesFor({ 'sign-in.provider': 'GitHubOAuth', count: 3 })).toBeUndefined();
	});
});
