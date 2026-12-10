// A schema held to an index for each foreign key and for each lookup read through one.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { migrated, scansOf, unindexedKeys } from './schema.ts';

let made: string | undefined;
afterEach(() => made && rmSync(made, { recursive: true }));

/** A directory of `migrations` by their file names, as drizzle writes them. */
function directoryOf(migrations: Record<string, string>): URL {
	made = mkdtempSync(join(tmpdir(), 'schema-'));
	for (const [name, sql] of Object.entries(migrations)) writeFileSync(join(made, name), sql);
	return pathToFileURL(`${made}/`);
}

const PEOPLE = `CREATE TABLE person (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE note (id INTEGER PRIMARY KEY, person INTEGER REFERENCES person(id), body TEXT);`;

describe('the schema', () => {
	it('names a foreign key no index leads, until a later migration gives it one', () => {
		const bare = migrated([directoryOf({ '0000_people.sql': PEOPLE })]);
		expect(unindexedKeys(bare)).toEqual(['note(person)']);
		const indexed = migrated([
			directoryOf({
				'0000_people.sql': PEOPLE,
				'0001_index.sql': 'CREATE INDEX note_person ON note (person);',
			}),
		]);
		expect(unindexedKeys(indexed)).toEqual([]);
	});

	it('names the table a lookup scans, and none once it reads by an index', () => {
		const database = migrated([
			directoryOf({
				'0000_people.sql': PEOPLE,
				'0001_index.sql': 'CREATE INDEX note_person ON note (person);',
			}),
		]);
		expect(scansOf(database, 'SELECT id FROM note WHERE person = ?')).toEqual([]);
		expect(scansOf(database, 'SELECT id FROM note WHERE body = ?')).toHaveLength(1);
	});
});
