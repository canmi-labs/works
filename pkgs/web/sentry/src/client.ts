import { init, SDK_VERSION } from '@sentry/sveltekit';
import { leftFor } from '../../behavior/src/redeployed.ts';
import { disclose, versioned } from '../../disclose/src/index.ts';

/** The options the browser SDK starts with, the app's own DSN and environment among them. */
export type ClientOptions = NonNullable<Parameters<typeof init>[0]>;

/** Starts the browser SDK, and names it where a profiler reads it, as a bundle sets no global. */
export function initClient(options: ClientOptions): void {
	// A missing module the page is already loading whole for is a deploy, sent to nobody.
	init({
		...options,
		beforeSend: (event, hint) => (leftFor(hint.originalException) ? null : event),
	});
	// Its own `__SENTRY__` names it, so the version alone is told, and only where versions are.
	if (versioned(import.meta.env.VITE_DISCLOSURE)) disclose({ 'Sentry.SDK_VERSION': SDK_VERSION });
}
