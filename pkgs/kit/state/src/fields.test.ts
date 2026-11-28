// A preference cookie's parts, read and written one way, every value made up.
import { describe, expect, it } from 'vitest';
import { readFields, writeFields } from './fields.ts';

describe('fields', () => {
	it('writes a first value and its fields, each part encoded, and reads them back', () => {
		const raw = writeFields('Etc/GMT+5', { mode: 'fixed', device: 'a&b=c d' });
		expect(raw).toBe('Etc%2FGMT%2B5&mode=fixed&device=a%26b%3Dc%20d');
		expect(readFields(raw)).toEqual({
			first: 'Etc/GMT+5',
			fields: { mode: 'fixed', device: 'a&b=c d' },
		});
	});

	it('reads fields with no first value, and the theme’s own cookie alike', () => {
		expect(readFields('title=off&squircle=off')).toEqual({
			first: undefined,
			fields: { title: 'off', squircle: 'off' },
		});
		expect(readFields('light&mode=system&sun=713-1327')).toEqual({
			first: 'light',
			fields: { mode: 'system', sun: '713-1327' },
		});
	});

	it('keeps no cookie for nothing, and passes over a part not encoded right', () => {
		expect(writeFields(undefined, { title: undefined })).toBeUndefined();
		expect(readFields(undefined)).toEqual({ first: undefined, fields: {} });
		expect(readFields('%E0&mode=%E0&scroll=on')).toEqual({
			first: undefined,
			fields: { scroll: 'on' },
		});
	});
});
