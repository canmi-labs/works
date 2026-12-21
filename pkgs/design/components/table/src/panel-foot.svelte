<script lang="ts">
	/**
	 * The foot of a table row's open panel, its last part, its actions in a row on the panel's own
	 * ground. ./table.svelte draws the panel.
	 */
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="flex flex-wrap items-center gap-3">
	{@render children()}
</div>
