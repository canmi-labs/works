import type { sentrySvelteKit } from '@sentry/sveltekit/vite';

/** What `sentrySvelteKit` takes, which Sentry does not name in its published surface. */
type PluginOptions = NonNullable<Parameters<typeof sentrySvelteKit>[0]>;

/** The environment a build reads. */
type BuildEnv = Readonly<Record<string, string | undefined>>;

/**
 * Whether this build sends its source maps to Sentry, only with `SENTRY_AUTH_TOKEN` set and
 * `SENTRY_SKIP_UPLOAD` unset. Workers Builds holds no token yet, so it sends none.
 */
export function uploadsSourceMaps(env: BuildEnv): boolean {
	if (env.SENTRY_SKIP_UPLOAD) return false;
	return Boolean(env.SENTRY_AUTH_TOKEN);
}

/**
 * The plugin's options, the maps deleted once uploaded from the build and from the copy the adapter
 * already made of it, which the Worker serves, so it ships none.
 */
export function pluginOptions(upload: boolean, env: BuildEnv, project: string): PluginOptions {
	return {
		org: 'canmi',
		project,
		autoUploadSourceMaps: upload,
		authToken: upload ? env.SENTRY_AUTH_TOKEN : undefined,
		telemetry: false,
		sourcemaps: {
			filesToDeleteAfterUpload: ['.svelte-kit/output/**/*.map', '.svelte-kit/cloudflare/**/*.map'],
		},
	};
}

/**
 * Vite's `build.sourcemap`. Hidden maps carry no `sourceMappingURL`, and a build that does not
 * upload writes none, since a map left behind would ship the source as an asset.
 */
export function sourcemapSetting(upload: boolean): 'hidden' | false {
	return upload ? 'hidden' : false;
}
