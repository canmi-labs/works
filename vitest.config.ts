import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	// A `.svelte.ts` module holds runes, which Svelte's compiler turns into code before a test runs.
	plugins: [svelte()],
	test: {
		// The packages, and lib-local, which every consumer runs from here.
		include: ['pkgs/**/*.test.ts', '.mise/tasks/**/*.test.ts'],
		exclude: ['**/node_modules/**', '**/dist/**'],
	},
});
