<script lang="ts">
	/**
	 * A page's own inset in the shell's main area and its parts a gap apart, held by the page so a
	 * page on the whole screen keeps the same. Copied into src/error.html, held by its test.
	 */
	import type { Snippet } from 'svelte';

	let {
		children,
		whole = false,
	}: {
		children: Snippet;
		/** The whole screen, on a page with no frame, rather than the frame's main area. */
		whole?: boolean;
	} = $props();
</script>

<div
	class="mx-auto flex w-full grow flex-col gap-6 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-8 {whole
		? 'min-h-dvh'
		: 'min-h-full'}"
>
	{@render children()}
</div>
