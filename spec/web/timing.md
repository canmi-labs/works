# Timing: what answering a request waited on

`@canmi/web/timing` says on every answer of a SvelteKit app what answering it waited on, each step
and then the whole, in the `Server-Timing` header a browser's network panel reads. It was the
console's own, moved here on 2026-12-07 by the author's word so every app says it alike.

## Every answer says its steps and the whole

**`serverTimed` is a handle an app puts in its `sequence`**, ahead of every handle whose waiting it
should count, and the answer leaves with `server-timing: session;dur=12.3, total;dur=18.0`, each step
in the order it finished and `total` last, the time from that handle to the answer.

**`timed(event, name, act, description?)` waits on `act` as the step `name`** of answering `event`,
handing its answer on and keeping the step whether `act` answers or fails. A description, given as
words or worked out from the answer, is said as the step's `desc`, quoted, its quotes and
backslashes escaped. A Worker's clock moves only across I/O, so a step's time is its waiting, and
work on the CPU shows as none.

- **A step is kept by the request's `locals` object**, in a weak map, never as a field of it, so no
  app declares one and a request's steps go with it. SvelteKit hands each handle of a `sequence` a
  copy of the event, its tracing merged in, and every copy shares `locals`, so a step a later handle
  or a load keeps lands on the one list; an event with no `locals` is its own key.
- **An answer whose headers cannot be set**, as a fetch's or a redirect's, is copied with the
  header added, its body, status and other headers kept.
