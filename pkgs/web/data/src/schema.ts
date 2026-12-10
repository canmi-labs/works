/**
 * What a test holds an app's database to, made by its migrations in memory, each foreign key
 * leading an index and each hot lookup read through one, from the console, spec/web/schema.md.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

/** A database in memory made by every migration under `directories`, in each one's order. */
export function migrated(directories: readonly URL[]): DatabaseSync {
	const database = new DatabaseSync(':memory:');
	for (const directory of directories) {
		const files = readdirSync(directory).filter((file) => file.endsWith('.sql'));
		for (const file of files.toSorted())
			database.exec(readFileSync(new URL(file, directory), 'utf8'));
	}
	database.exec('PRAGMA foreign_keys=ON');
	return database;
}

const rows = <T>(database: DatabaseSync, sql: string) => database.prepare(sql).all() as T[];

/** Every table the migrations made, past SQLite's, D1's and the migrations' own. */
function tablesOf(database: DatabaseSync): string[] {
	return rows<{ name: string }>(
		database,
		"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name != 'd1_migrations'",
	).map(({ name }) => name);
}

/** The columns each index of `table` leads with, an INTEGER PRIMARY KEY's rowid among them. */
function leadingColumns(database: DatabaseSync, table: string): string[][] {
	const indexes = rows<{ name: string }>(database, `PRAGMA index_list("${table}")`).map(
		({ name }) =>
			rows<{ name: string }>(database, `PRAGMA index_info("${name}")`).map(
				({ name: column }) => column,
			),
	);
	const rowid = rows<{ name: string; pk: number; type: string }>(
		database,
		`PRAGMA table_info("${table}")`,
	)
		.filter(({ pk, type }) => pk === 1 && type.toUpperCase() === 'INTEGER')
		.map(({ name }) => [name]);
	return [...indexes, ...rowid];
}

/** Each foreign key of `table` as the columns it holds, a key over several kept whole. */
function foreignKeysOf(database: DatabaseSync, table: string): string[][] {
	const keys = new Map<number, string[]>();
	for (const { id, from } of rows<{ id: number; from: string }>(
		database,
		`PRAGMA foreign_key_list("${table}")`,
	))
		keys.set(id, [...(keys.get(id) ?? []), from]);
	return [...keys.values()];
}

/** Every foreign key no index leads with its columns, as `table(column)`, none where all are. */
export function unindexedKeys(database: DatabaseSync): string[] {
	return tablesOf(database).flatMap((table) => {
		const leading = leadingColumns(database, table);
		return foreignKeysOf(database, table)
			.filter(
				(key) =>
					!leading.some(
						(columns) =>
							columns.length >= key.length &&
							key.every((column) => columns.slice(0, key.length).includes(column)),
					),
			)
			.map((key) => `${table}(${key.join(', ')})`);
	});
}

/** Each table `sql` would scan whole, as its query plan says, none where it reads by an index. */
export function scansOf(database: DatabaseSync, sql: string): string[] {
	const plan = rows<{ detail: string }>(
		database,
		`EXPLAIN QUERY PLAN ${sql.replaceAll('?', 'NULL')}`,
	);
	return plan.map(({ detail }) => detail).filter((detail) => detail.startsWith('SCAN '));
}
