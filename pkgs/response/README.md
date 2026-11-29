# Response

One JSON response envelope for TypeScript APIs, shared with the
[`response`](https://crates.io/crates/response) crate on the Rust side.

## Quick start

```sh
npm install @canmi/response
```

```ts
import { envelope } from '@canmi/response';

// Your own codes, each one of three forms: invalid_*, no_such_* or *_unavailable.
const answers = envelope({
	no_such_route: 'No route for this path',
	invalid_label: 'This label cannot be used',
});

// On the server, a standard Response either way, its keys in snake_case.
answers.success({ signedInAt: 1 });
answers.failure(404, 'no_such_route');

// On the client, the data in camelCase, or an error naming the code.
const tags = answers.unwrap<string[]>(await response.json(), 'tags');
```

Every answer is one of two shapes:

```json
{ "status": "success", "data": { "signed_in_at": 1 } }
{ "status": "error", "code": "no_such_route", "message": "No route for this path" }
```

## Features

- **One shape, two languages** — `ApiResponse<T>` here and `Envelope<T>` in the `response` crate
  serialize the same, and both are tested against one set of fixtures.
- **Your own codes** — `envelope(codes)` takes your table, so a typo is a type error, each code
  carries a default message, and a code outside the three forms does not type-check.
- **snake_case on the wire** — keys are turned once at each edge, camelCase in code, with
  `acronyms` for words such as `JSON` kept whole.
- **Plain `Response`** — `success` and `failure` return a Web `Response`, uncached, for Workers,
  Hono, SvelteKit or anything else that speaks fetch. A refusal may carry `data`.
- **One way back** — `unwrap` returns the data, or throws with the code and the message.
- **Hono** — `envelopeErrors(answers, app)` from `@canmi/response/hono` answers a path no route
  takes and an error thrown below a route in the envelope rather than Hono's plain text. `hono` is
  an optional peer, needed only for this subpath.

## License

Released under the MIT License © 2024 [Canmi](https://canmi.net)
