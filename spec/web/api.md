# An app's calls under /api/

## An app's calls are made once from its registries

**`createApi` of `@canmi/web/api` makes an app's calls once, from its registries**: the facets a page
asks and a load hands on, and the commands it sends, each a Valibot contract, over the app's
envelope, `@canmi/response`'s, [../response/envelope.md](../response/envelope.md), and its cache. The
names, parameters and answers are typed by the registries, so a facet or a command that does not
exist, a live facet a load would wait on, or a parameter of the wrong shape does not type-check.
**What the server reads too stays a plain module**: the contracts and their addresses,
`@canmi/web/api/contract`; the router answering them, `/api/server`; what the server keeps of live
answers, `/api/kept`; and the head's hold, `/api/hold`, so a router keys its readers by the same names and stays exhaustive. **A plain module
needs none of SvelteKit's modules**, as a Worker's second build bundles it outside SvelteKit: it reads
development through `esm-env`, and `plain.test.ts` loads each with nothing standing in for `$app`.
An app's test that sets development by `vi.mock('esm-env')` names `esm-env` among its own development
dependencies, as pnpm does not hoist web's to the app. What only the app
knows comes in as an option: where the cache is kept on disk, the words a lost read is answered in,
how a recent proof is asked over the page, the wait the page shows while a command is under way,
where a path was scrolled to, and where a blown fuse is said. The console's architecture is the one
followed, by the author's word.

## A call is a facet or a command under /api/

**What a page asks for itself is a facet, asked by GET; a change a person makes is a command, sent
by POST as JSON**, each asked at the page's own origin plus `/api/`: at its name in development,
and in a build at the short hex of a BLAKE3 over its name, revision and both schemas' required
fields, `addressOf`, so the address moves with the contract and not with a message. **A contract
grows by optional fields alone and keeps its address**, an optional entry of any object left out of
the hash by `required`; a required field added, removed or retyped, or an optional one made required,
moves it, and nothing else need be kept: no alias and no version number, as the author decided on
2026-12-14. **A page asking an address the server no longer holds is older than its contract**, and
`createApi`'s `outdated` is told once, the first time a call is refused `no_such_route`, so a page may
reload and an app ask to be updated. A contract may be answered to a
person not signed in, `open`, ask a recent proof, `proved`, always or where a field holds one of
the values listed, or be answered to an admin alone. Keys cross the wire in snake_case and are
camelCase in code, turned once at each edge by the envelope, so the cache holds camelCase.

**A call carries the scope its page's path names, and is cached apart by it**: `createApi`'s `scope`
names a query parameter and reads the scope from a path, as the tenant a first segment names, and
every facet and command a page under it calls carries it, `/api/{name}?{parameter}={scope}`, its
answer cached under a key holding the scope between the name and the parameters. So one address
root serves every scope, no contract declares the parameter, and one scope's answers never stand
for another's. A load reads the scope from the page it loads, a send from the page open, and an app
with no `scope` calls unscoped as before. The app's server reads the parameter and takes it off before a
contract reads the rest.

## The server answers each call by its address

**`route(app, routes)` of `@canmi/web/api/server` answers an app's calls on its Hono app**, as the
console first answered them, moved here on 2026-12-07 by the author's word so every app answers
alike: every facet by GET and every command by POST at `/api/` plus its address, a call it holds no
address for refused `no_such_route`. A command is taken only from a page on the origin it is sent
to, `invalid_origin`, and a contract that is not `open` only from someone signed in,
`invalid_session`. What a call takes, a facet's query or a command's JSON body, is read through the
envelope's `camelKeys` and the contract's schema, refused `invalid_parameters` or `invalid_body`, a
body refused in its schema's own words. The app's reader answers in the envelope; a `Refused` it
throws by `refuse(status, code, words?, data?)` is answered as that code, and a cookie it sets by
the call's `setCookie` leaves with the answer.

- **What only the app knows comes in as its own**: who asked, by `contextOf` and `signedIn`; a
  refusal of its own before reading, `admit`, as the console's admin and recent proof; and what
  follows a reading, `following`, as the console's kept answers. Every app's envelope holds the five
  codes the router answers, `RouterCode`.

## A value a command may refuse is asked first

**Whatever a command may refuse a typed value for, a read-only facet answers first in the
command's own words**, asked once typing has rested 400ms by `settled`, never on each key and never
only at the save, the save still sent and refused where the answer came too late.

## A facet's answer is cached as it declares

**Every facet's answer is kept in the browser's one TanStack Query cache, and on disk under the
app's key for three days, for the person signed in alone**: kept with their id, so one kept for
another is dropped whole. Each facet declares its `source`, `database` where the app's own database
answers it and `live` where it reaches past it, how long it stays `fresh`, and whether it `persist`s
on disk. A load awaits a database facet through `asked` and hands a live one on through `live`,
which the server never reads past the database: it draws the answer it kept for the person, or
waits where it kept none, and the browser hydrates on what the server drew, draws the answer kept on
disk where it is newer, then reads it again behind where it is due. On a navigation a live read with
nothing cached is waited on up to `LIVE_WAIT_MS`. An answer is due once older than `fresh`, and on a
reload every answer the reloaded page asks that was read before it is read again once behind what
it shows. A read behind a load runs the load again only where the answer changed, and a run it
brings on reads nothing behind, so no read can bring on another; what no test reaches is held by a
fuse on each address, past `FUSE_ASKS` asks in `FUSE_WINDOW_MS` answered as lost until the page loads
again and said once. A command declares what it `touches` and may declare what it `answers`; once
done, `send` cuts short any read of what it touches, reads a live answer again in place, drops a
database one, and runs again the loads drawn from them.

## No read brings on another, held by every app's test

**`@canmi/web/api/loops` is what an app's test runs its loads in**, moved from the console on
2026-12-10 by the author's word: `changingFetch` answers every ask of `/api/` with what no read
before it answered, `kitStandIn` stands in for SvelteKit, its `invalidate` running a load again on
each key it depends on and its runs counted to `STEP_CAP`, and `cacheStates` sets the cache empty,
young, stale or just reloaded before a move. An app's test asks every database facet in each state
and runs every load on disk cold and stale, and expects each read once and each load run again once
at most, so a new facet or page is held with nothing added; its `vi.mock`s stay its own.

## The server keeps the latest live answers

**The server keeps each person's latest answer of every live facet that persists**, by facet and
parameters as `paramsKey` writes them, so a reload is drawn whole on the server with no hold: served
for `KEPT_ON_SERVER_MS`, one hour, none past `KEPT_BODY_MAX`. A render asks every live part of a
load in one read at `KEPT_ADDRESS`, `keptAddress` writing the asks and `asksOf` reading them back.
How the server stores them is the app's.

## A reload is held until its answers show

**A reload the server drew whole is marked `data-served` and never held**, whole where its render
drew no live part with nothing kept, every one it asked found kept or none asked, by the author's
word on 2026-12-22. `fillDrawn` marks any other `data-lacking` with the asks it drew so, and a
reload of a page that read a live facet before is held unseen by the head's `holdScript` only where
the cache on disk holds an answer for one of them, until the page has hydrated, the disk is read
back and the kept answers are drawn, its scroll place set in the same lift; the script lifts the
hold after `HOLD_CAP_MS` whatever happens. A page the disk can draw no more of than the server did
is never hidden. The paths whose loads
read a live facet are kept as `live.paths` in the app's `reader` record, through
`@canmi/kit/state/kept`.
