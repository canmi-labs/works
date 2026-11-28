import { describe, expect, it } from 'vitest';
import { pluginOptions, sourcemapSetting, uploadsSourceMaps } from './build';

describe('uploadsSourceMaps', () => {
	it('uploads only when the token is set', () => {
		expect(uploadsSourceMaps({ SENTRY_AUTH_TOKEN: 't' })).toBe(true);
		expect(uploadsSourceMaps({})).toBe(false);
		expect(uploadsSourceMaps({ SENTRY_AUTH_TOKEN: '' })).toBe(false);
	});

	it('skips on any non-empty SENTRY_SKIP_UPLOAD, whatever the token says', () => {
		expect(uploadsSourceMaps({ SENTRY_AUTH_TOKEN: 't', SENTRY_SKIP_UPLOAD: '1' })).toBe(false);
		expect(uploadsSourceMaps({ SENTRY_AUTH_TOKEN: 't', SENTRY_SKIP_UPLOAD: '0' })).toBe(false);
		expect(uploadsSourceMaps({ SENTRY_AUTH_TOKEN: 't', SENTRY_SKIP_UPLOAD: '' })).toBe(true);
	});
});

describe('pluginOptions', () => {
	const env = { SENTRY_AUTH_TOKEN: 'secret' };
	const maps = ['.svelte-kit/output/**/*.map', '.svelte-kit/cloudflare/**/*.map'];

	it('passes the token and deletes the maps when uploading', () => {
		expect(pluginOptions(true, env, 'p')).toEqual({
			org: 'canmi',
			project: 'p',
			autoUploadSourceMaps: true,
			authToken: 'secret',
			telemetry: false,
			sourcemaps: { filesToDeleteAfterUpload: maps },
		});
	});

	it('withholds the token when not uploading', () => {
		const options = pluginOptions(false, env, 'p');
		expect(options.autoUploadSourceMaps).toBe(false);
		expect(options.authToken).toBeUndefined();
	});

	it('emits hidden maps only for a build that uploads', () => {
		expect(sourcemapSetting(true)).toBe('hidden');
		expect(sourcemapSetting(false)).toBe(false);
	});
});
