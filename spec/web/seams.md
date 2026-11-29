# The SvelteKit glue for kept

**`wireSeams({ reader, tab })` wires every seam of `@canmi/kit/state/kept`**,
[../kit/state.md](../kit/state.md): the request is read from `page.data.cookies` of `$app/state`,
which the root layout's server load fills, and the two records are kept as given.

**It is called at module load, from `hooks.client.ts` and from `hooks.server.ts`**, never from the
root layout. A start that fails because a deploy took a module reaches `unhandledrejection` before
any layout runs, and the head's script is filled by `transformPageChunk` outside the render, and
both read the tab's record. The glue only stores functions, and the request is read when a
preference is, so wiring it before any request is safe.

**What reads the tab's record takes no argument for it**: `redeployed(error, url)`,
`startMissed(error)` and `zoneScript(domain, drawn)` read it from kept.
