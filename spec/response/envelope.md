# The envelope

## Every answer is one envelope

An API built on this package, in TypeScript or in Rust, answers in one shape:
`{ "status": "success", "data": ... }` or `{ "status": "error", "code": ..., "message": ... }`, a
refusal carrying `data` too where it says more than its code. The npm package and the `response`
crate are its two halves, tested against the same fixtures, `src/fixtures.json`, so the two
languages cannot drift apart. A success carries what the route answers and nothing else. A body that
is the thing itself -- an image, a file, a redirect -- is not wrapped. **Every answer is uncached**,
`Cache-Control: no-store`, as each is read for the one asking.

**Keys cross the wire in snake_case and are camelCase in code**, turned once at each edge: `success`
and a refusal's `data` are sent through `snakeKeys`, and `unwrap` reads through `camelKeys`. A word
another standard spells in capitals, as WebAuthn's `clientDataJSON`, is named to `wire` or to
`envelope` among its `acronyms`, and turned as one word and back in capitals; any other run of
capitals turns letter by letter. Rust's own names are snake_case already.

**A failure carries a code and a message, both always.** The code is for a program: lowercase with
underscores, and not the HTTP status, which the response already has. The message is for a person,
one line of English. Each code has a default message in its table, so a refusal names its code, and a
moment with something more exact to say says it instead.

## An app answers from its own table of codes

**`envelope(codes)` is an app's envelope**: `failure`, `success`, `errorBody` and `unwrap` over the
app's own table, its `Code` the table's keys, as the console answers from its own. **A code takes
one of three forms**, by the author's word that the console's design wins: `no_such_*` for something
asked for by a name or an id that does not exist, `invalid_*` for a request that is malformed or
refused, and `*_unavailable` for something that could not be reached or read at this moment; the
factory's type refuses a table holding any other.

**`codes.json` is the platform's services' table**, read by the crate, whose `forbidden_*`,
`rate_limited` and `job_running` are not yet in the three forms; they move into them as those
services next take the envelope. A message there opens with a capital and ends without a stop, which
the package's test holds.

## A client reads an answer one way

**The envelope is decoded in one place, in each language**: `decode` in the crate, into the data a
success carries or a `DecodeError` that is either the refusal, its code and message, or a body that
was no envelope; an envelope's `unwrap` in the package, which throws with the same. What the data must look like
is the caller's type; the envelope's reader knows `status` and nothing else. A program does not
write its own.

## A program's tests hold what it answers to the catalog in one line

`assert_cataloged(&[include_str!("api.rs")])` finds every code a source answers beside a status and
fails naming each the catalog lacks; TypeScript has the `Code` type instead.

## A service's own codes are read the same way the catalog is

A code only one service answers is declared in that service's `codes.json`,
`{ "<code>": { "status": <4xx or 5xx>, "message": ... } }`, never added here -- RFC v7g2p. `Codes`
reads it, answers with its status and message, and gives the two tests every such service runs:
`assert_well_formed`, that no code is the catalog's already and each reads as this file says a code
and a message read, and `assert_declared`, that every code the sources name is declared.

## A Hono API answers its own refusals in the envelope

`@canmi/response/hono`'s `envelopeErrors(envelope, app)` answers a path no route takes,
`no_such_route` unless the app names another, and an error thrown below a route,
`service_unavailable`, both from the app's own table, which must hold them, each `no-store` unless
the app says more. Hono's own answer is `text/plain`, which a caller parsing JSON
reads as a syntax error rather than a message.

## `codes.json` lives in the npm package and is linked into the crate

`cargo package` takes only what is under the crate's own directory, and follows a symbolic link to
copy what it names, so `crates/response/codes.json` and `src/fixtures.json` are links to the npm
package's. The catalog is edited there, once.
