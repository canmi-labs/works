import { existsSync } from 'node:fs';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { emitDts } from 'svelte2tsx';
import { defineConfig } from 'tsdown';

/**
 * Declares each component as `@sveltejs/package` does, svelte2tsx on ./tsconfig.json, and keeps
 * its `.svelte.d.ts` beside the component in dist/, the modules' own declarations being tsdown's.
 */
async function declareComponents(): Promise<void> {
	const here = import.meta.dirname;
	const out = await mkdtemp(join(tmpdir(), 'design-declarations-'));
	try {
		const shims = createRequire(import.meta.url).resolve('svelte2tsx/svelte-shims-v4.d.ts');
		await emitDts({ libRoot: here, svelteShimsPath: shims, declarationDir: out });
		for (const file of await readdir(out, { recursive: true })) {
			// A component's alone, as a `.svelte.ts` module is declared by tsdown with the rest.
			const component = file.endsWith('.svelte.d.ts') && existsSync(join(here, file.slice(0, -5)));
			if (component) await cp(join(out, file), join(here, 'dist', file));
		}
	} finally {
		await rm(out, { recursive: true, force: true });
	}
}

// One output per source file, named as the source is; what is not TypeScript, a component or a
// sheet, is copied as it is, beside the modules it imports.
export default defineConfig({
	entry: [
		'components/controls/src/held.svelte.ts',
		'components/controls/src/raised.ts',
		'components/error-page/src/words.ts',
		'components/fields/src/box.ts',
		'components/fields/src/keys.ts',
		'components/icon/src/optics.ts',
		'components/notes/src/notify.svelte.ts',
		'components/settings/src/look.ts',
		'components/table/src/choice.ts',
		'contract/src/index.ts',
		'layouts/shell/src/folding.ts',
		'layouts/shell/src/morph.ts',
		'layouts/shell/src/waiting.svelte.ts',
		'scale/src/scale.stylex.ts',
		'styles/src/early.ts',
		'styles/src/framed.ts',
		'styles/src/scrolling.ts',
		'styles/src/selecting.ts',
		'styles/src/spacing.ts',
	],
	unbundle: true,
	// The package's own directory, so `dist/` mirrors it whatever the entries have in common.
	root: '.',
	format: 'esm',
	platform: 'neutral',
	dts: true,
	outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
	hooks: { 'build:done': declareComponents },
	copy: [
		{ from: 'components/controls/src/button.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/checkbox.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/confirm-words.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/quiet-link.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/segmented.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/switch.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/theme-switch.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/controls/src/toggle-button.svelte', to: 'dist/components/controls/src' },
		{ from: 'components/error-page/src/client.svelte', to: 'dist/components/error-page/src' },
		{ from: 'components/error-page/src/offer.svelte', to: 'dist/components/error-page/src' },
		{ from: 'components/error-page/src/status.svelte', to: 'dist/components/error-page/src' },
		{ from: 'components/fields/src/code-input.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/copy-field.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/field.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/key-hint.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/list-choice.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/zone-choice.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/search-box.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/fields/src/text-input.svelte', to: 'dist/components/fields/src' },
		{ from: 'components/icon/src/fold-chevron.svelte', to: 'dist/components/icon/src' },
		{ from: 'components/icon/src/icon-button.svelte', to: 'dist/components/icon/src' },
		{ from: 'components/icon/src/icon.svelte', to: 'dist/components/icon/src' },
		{ from: 'components/menus/src/menu-content.svelte', to: 'dist/components/menus/src' },
		{ from: 'components/menus/src/menu-group.svelte', to: 'dist/components/menus/src' },
		{ from: 'components/menus/src/menu-row.svelte', to: 'dist/components/menus/src' },
		{ from: 'components/menus/src/more-menu.svelte', to: 'dist/components/menus/src' },
		{ from: 'components/notes/src/notices.svelte', to: 'dist/components/notes/src' },
		{ from: 'components/notes/src/pill.svelte', to: 'dist/components/notes/src' },
		{ from: 'components/notes/src/top-pill.svelte', to: 'dist/components/notes/src' },
		{ from: 'components/point/src/point.svelte', to: 'dist/components/point/src' },
		{ from: 'components/settings/src/card.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/settings/src/fold.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/settings/src/meter.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/settings/src/page.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/settings/src/pair.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/settings/src/section.svelte', to: 'dist/components/settings/src' },
		{ from: 'components/table/src/panel-foot.svelte', to: 'dist/components/table/src' },
		{ from: 'components/table/src/pick.svelte', to: 'dist/components/table/src' },
		{ from: 'components/table/src/table.svelte', to: 'dist/components/table/src' },
		{
			from: 'components/theme-scope/src/theme-scope.svelte',
			to: 'dist/components/theme-scope/src',
		},
		{ from: 'components/tips/src/info.svelte', to: 'dist/components/tips/src' },
		{ from: 'components/tips/src/tooltip.svelte', to: 'dist/components/tips/src' },
		{ from: 'layouts/page/src/page-head.svelte', to: 'dist/layouts/page/src' },
		{ from: 'layouts/page/src/page.svelte', to: 'dist/layouts/page/src' },
		{ from: 'layouts/shell/src/back-link.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/loading-bar.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/move.css', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/nav-heading.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/nav-link.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/nav-selection.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/shell.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'layouts/shell/src/up-link.svelte', to: 'dist/layouts/shell/src' },
		{ from: 'styles/src/concrete.css', to: 'dist/styles/src' },
		{ from: 'styles/src/corners.css', to: 'dist/styles/src' },
		{ from: 'styles/src/drawn.css', to: 'dist/styles/src' },
		{ from: 'styles/src/interaction.css', to: 'dist/styles/src' },
		{ from: 'styles/src/mono.css', to: 'dist/styles/src' },
		{ from: 'styles/src/palette.css', to: 'dist/styles/src' },
		{ from: 'styles/src/tailwind.css', to: 'dist/styles/src' },
	],
});
