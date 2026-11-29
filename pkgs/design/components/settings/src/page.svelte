<script lang="ts">
	/** A settings page's column, its cards a reading width wide in the middle, a step apart. */
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-6">{@render children()}</div>
