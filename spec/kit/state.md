# What a page remembers: records a project declares, one mechanism

`@canmi/kit/behavior/state` is the mechanism, and holds no records. **A project declares each of
its records as data** -- `record(key, steps)` -- and pairs it with a storage area at every call
site: the site's `reader` in `localStorage["state"]`, what is true of the person, and `tab` in
`sessionStorage["state"]`, what is true of this sitting. A fact that would otherwise arrive as a
loose key of its own goes in one of a project's records, which is how a reader's storage is kept
from becoming a scatter of names nothing owns and nothing can move together. Kit modules that keep
a fact -- resize, progress, brevity -- take the record as an argument and never name one of their
own. There is no eviction, no staleness and no serialization beyond `JSON`, because none of these
facts expire and all of them are small. Decided with the author on 2026-10-10: the steps are each
project's, and how a step runs is the kit's.

**A preference is kept in a cookie on the domain and in memory, by `@canmi/kit/state/kept`**, and
read by the scroll switch, the zone, motion, typed titles, the theme in force and the corners. Kit
depends on no framework, so what an app's framework knows is handed in through three seams, each
given once as the app starts and before anything reads a preference: `keepRequestIn(read)`, how
the server reads a cookie the request carried; `keepLocalIn(record)`, the `reader` record a fact
of this host is kept in; and `keepTabIn(record)`, the `tab` record. **A seam read before it is
given throws `SeamNotWired`**, since a missed wire would otherwise draw every preference at its
default and show as a flash rather than an error. A SvelteKit app wires all three with
`@canmi/web/seams`, [../web/seams.md](../web/seams.md).

**The zone dates are drawn in is `@canmi/kit/state/zone`**: the head's `zoneScript` writes the
device's zone into the `timezone` cookie before the first frame, so the server draws a page in the
reader's zone and no time flashes from UTC to theirs, `zoneInForce` is the zone every date is
formatted in, the chosen one else the device's, and `saveZone` keeps a choice or lets it follow the
device again. What a picker offers, the zones grouped and found by typing, is `state/zones`.

**The head runs one script, made of parts an app lists, `@canmi/kit/state/head`**, moved from the
console on 2026-12-10: `headOf(parts, ...args)` runs each part on its own, so one that fails stops
none after it, and each part names what the first frame would draw wrong were it run any later.
`headProblems` is what an app's test holds it to, given its `app.html` and pages as text: one script
in `app.html`, none in a page's head, each part named once and saying what it prevents, and the
whole parsing under the app's budget.

**Keys are flat and dotted.** `support.preferred`, not a `support` object with a `preferred` inside
it. Nesting buys grouping the dot already expresses, and costs every reader and writer a walk down a
path that may not exist yet.

**A migration is data, and the kit executes it.** A record's steps are a list, and `steps[0]`
takes version 1 to 2, so the version is one more than the step count and stands from the first
write -- a record written without a version could never be migrated, because the code migrating
it would have no way to know what it is looking at. A step maps each key it changes to a function
from that key's old value to its new one. The function runs only where the key is present.
Returning `undefined` drops the key, and so does throwing, because a step has nowhere to report
to. Nothing about how a step runs is a project's to write.

**A record from a later version is left alone rather than reset.** That is a reader whose other
device runs a newer build, and the keys this build understands are still readable inside it. A
record that is not an object, or carries no usable version, is replaced, because nothing in it can be
placed.

**Records that share a key name in different storage areas are separate records**: each has its
own steps and version, and a step written for one never runs against another.

**A collection is the exception to flat and dotted.** `video.at` is one key holding a map from
clip reference to position, because its keys are not names a site chooses: they are whatever its
articles refer to. The rule is about names, not about depth, and one fact whose shape is a map is
not a group of facts that wanted a prefix. It also makes the collection readable and clearable in
one go, where a scatter of `video.at.<reference>` would not be.

**The collection is not capped, and that is a decision rather than an omission.** An entry carries
a position and a still of about a kilobyte, so a thousand clips is about a megabyte -- a
single-digit fraction of a quota measured in megabytes -- and a tab is short: the number of
distinct clips a reader opens in one sitting is nowhere near a thousand.

**The store is passed in rather than reached for**, so the tests hand over a plain object and no
global is installed to reach this. The record and the store are named separately at every call
site for the same reason: in production they always pair, and a test is the place where they do
not.

**A fallback names the kind of thing wanted, and `undefined` is not a kind.** The container compares
what it found against the kind it was asked for, so a read whose fallback is `undefined` discards
every stored value; ask with `{}` for an object, and let the caller's own check refuse what is not
its shape.
