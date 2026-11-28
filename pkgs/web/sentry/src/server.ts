import { initCloudflareSentryHandle, sentryHandle } from '@sentry/sveltekit';
import type { Handle } from '@sveltejs/kit/hooks';

/** The options the server SDK starts with, the app's own DSN and environment among them. */
export type ServerOptions = Parameters<typeof initCloudflareSentryHandle>[0];

/** The handles that start and instrument the server SDK, first in `sequence`. */
export function serverHandles(options: ServerOptions): Handle[] {
	return [initCloudflareSentryHandle(options), sentryHandle()];
}
