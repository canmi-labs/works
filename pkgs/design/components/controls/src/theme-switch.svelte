<script lang="ts">
	/**
	 * A quick switch between light and dark, wherever one stands. A press always fixes the color
	 * opposite the one painted, so a theme following the system or the sun stops until Preferences
	 * saves that again. See spec/design/components.md, "A theme switch".
	 */
	import * as stylex from '@stylexjs/stylex';
	import BrightnessIcon from '@tabler/icons-svelte-runes/icons/brightness-filled';
	import IconButton from '../../icon/src/icon-button.svelte';
	import { applied } from '@canmi/kit/theme/applied';
	import {
		applyTheme,
		currentTheme,
		storedTheme,
		themeCookies,
		type Theme,
	} from '@canmi/kit/theme';

	let {
		domain,
		variant = 'ghost',
	}: {
		/** Where the cookie is shared, every organization's host. */
		domain?: string;
		/** Its button's form, as ../../icon/src/icon-button.svelte draws each. */
		variant?: 'ghost' | 'bare';
	} = $props();

	function toggleTheme() {
		const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
		const sun = storedTheme()?.sun;
		applyTheme(next);
		const stored = { theme: next, mode: 'fixed' as const, ...(sun ? { sun } : {}) };
		for (const cookie of themeCookies(stored, domain)) document.cookie = cookie;
		applied.choice = next;
	}

	const styles = stylex.create({
		/** Faced as the page's theme says, its filled half on the other side in the dark. */
		mark: { transform: 'scaleX(calc(1 - 2 * var(--theme-dark)))' },
	});
</script>

<IconButton label="Switch between light and dark" {variant} onclick={toggleTheme}>
	<!-- One mark for both, mirrored in the dark so its filled half changes side. -->
	<BrightnessIcon
		size={variant === 'bare' ? 22 : 18}
		aria-hidden="true"
		class={stylex.attrs(styles.mark).class}
	/>
</IconButton>
