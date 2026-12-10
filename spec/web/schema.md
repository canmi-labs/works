# Schema: what a test holds an app's database to

`@canmi/web/schema` builds an app's database in memory from its own migrations and tells a test
what it reads too slowly. It was the console's schema test, moved here on 2026-12-10 by the
author's word so every app on D1 is held alike. It runs on node, by `node:sqlite`, and never in a
Worker.

## Every foreign key leads an index, and every hot lookup reads through one

**`migrated(directories)` is the database every migration under them makes**, each directory's
files in their numbered order, as wrangler applies them, foreign keys turned on.

**`unindexedKeys(database)` names every foreign key no index leads with**, as `table(column)`, since
SQLite makes none for a foreign key and every join or delete through it would scan. An INTEGER
PRIMARY KEY counts as its own index, being the rowid.

**`scansOf(database, sql)` names each table a query would scan whole**, by `EXPLAIN QUERY PLAN`
with every parameter read as NULL. An app's test lists each lookup a request asks, as it asks it,
and expects none, so a lookup that loses its index fails before it ships.
