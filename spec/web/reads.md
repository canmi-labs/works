# Reads: what most requests answer without the database

`@canmi/web/reads` keeps a read a short while in the Cache API where an app runs, so most requests
skip the database, and drops it at once where something changes it. It was the console's session
read, moved here on 2026-12-10 by the author's word so every app keeps its hot reads alike.

## A read is kept a short while and never past its end

**`keptRead(reads, key, read, until?)` answers the read `key` as kept, else reads it and keeps
it**, for `reads.seconds` in the store `reads.store`, so a request within that skips the database.
A value is never answered past the moment `until` names for it, as a session past its end, and a
read that finds nothing keeps nothing, so a gone row is read again at once. A key names nothing
secret, a session's id and never its token.

**`forgetReads(reads, keys)` drops what is kept of each key** the moment what changes it is made,
as a session signed out or replaced; anything else a person changes shows within `seconds`.

- **A runtime with no Cache API reads straight through**, tests and node among them, and a store
  that fails is read past, never answered as an error.
- The Cache API is the colo's own, so a store is kept where the app's placement runs it, which the
  apps pin beside their databases.
