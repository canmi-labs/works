# Pages: a signed-in page kept a minute

`@canmi/web/pages` keeps a signed-in person's whole page a minute in the Cache API where an app
runs, so a reload within it skips the database and the render. It was the console's, moved here on
2026-12-10 by the author's word so every app keeps pages alike; the console's docs/cache.md, "The
server keeps a page for a minute", holds why.

## A page is kept by its build, an epoch and what it read

**`pagesOf({ session, epochs, changing })` is an app's kept pages.** A page is kept at
`https://html.cache/v{build}/e{epoch}/{hash}` for `PAGE_KEPT_S`, the hash the BLAKE3 of one line of
JSON holding the session's id, the host, the path with its query and every cookie but the
session's, sorted, so a cookie that changes the render never reads a page drawn for another.

- **The epoch is one counter in the app's own database**, which `epochs` reads and bumps, kept where
  the app runs for `EPOCH_KEPT_S`. Every command answered and not refused bumps it, a POST under
  `/api/`, and so does each route in `changing` answered past a page, so nothing kept before a change
  is read again.
- **A page is kept only where it is answered 200 as HTML**, sets no cookie and says nothing itself
  of how it is cached, `keepable`; the app's hooks decide which requests may be read from a kept
  page at all, a signed-in GET of a page, never a sign-in or a development server.
