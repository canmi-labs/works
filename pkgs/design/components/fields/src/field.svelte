<script lang="ts">
	/**
	 * A text field with its label, by bits-ui, its hint and its problem read with it by assistive
	 * technology, and marked invalid while it has a problem. Its box is ./box.ts's, and `end` sets
	 * a control inside it at its end, as a button that puts the value back. A value changed from
	 * `saved`, or from what it opened with, and not emptied, is a change under way, and leaving the
	 * page while one stands is asked about first, though not by sending its own form, nor once the
	 * address already holds it where the page keeps it there.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Label } from 'bits-ui';
	import { onMount, untrack, type Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { borderWidth, fontSize, fontWeight } from '../../../scale/src/scale.stylex.js';
	import { framed } from '../../../styles/src/framed.js';
	import { glide } from '@canmi/kit/motion';
	import { box } from './box.js';

	let {
		label,
		hint,
		problem,
		mono = false,
		labelHidden = false,
		invalid = false,
		value = $bindable(),
		saved,
		keptAs,
		input = $bindable(),
		end,
		vacant,
		offered = false,
		glides = false,
		trail,
		...rest
	}: {
		label: string;
		/** What the value may be. */
		hint?: string;
		/** What is wrong with the value given. */
		problem?: string;
		/** In the mono face, as a name that becomes an address is. */
		mono?: boolean;
		/** Told to assistive technology alone, where its card names the one thing it holds. */
		labelHidden?: boolean;
		/** Marked invalid with its problem said elsewhere, as in a settings card's foot. */
		invalid?: boolean;
		value?: string;
		/** What is saved, which a change is told from, else the value it opened with. */
		saved?: string;
		/** The query the page keeps the value in, so leaving loses nothing once the address has it. */
		keptAs?: string;
		/** The input itself, for a control at its end to give focus back to. */
		input?: HTMLInputElement;
		end?: Snippet;
		/**
		 * What an empty field shows in its box until it is entered, the box ruled in dashes, as an
		 * offer to fill it; its placeholder waits until then.
		 */
		vacant?: Snippet;
		/** Drawn as its offer though it holds a value, as a draft opened with, until entered. */
		offered?: boolean;
		/**
		 * Its offer's words marked `data-glide` are what it shows once entered, its placeholder or its
		 * value, and slide to where they stand there as it is entered and back as it is left empty.
		 */
		glides?: boolean;
		/** Muted words that follow what is typed, as a name's domain does, drawn but never typed. */
		trail?: string;
	} & Omit<HTMLInputAttributes, 'id' | 'class' | 'value'> = $props();

	const id = $props.id();
	let focused = $state(false);
	/** While the offer's words slide, the placeholder or the value they become waits unshown. */
	let gliding = $state(false);
	/** Empty and not entered, where a field with a `vacant` offers itself instead. */
	const empty = $derived(vacant !== undefined && !focused && (offered || (value ?? '') === ''));

	const opened = untrack(() => value ?? '');
	/** Changed from what is saved and not emptied, which leaving would lose. */
	const underway = $derived.by(() => {
		const now = value ?? '';
		return now.trim() !== '' && now !== (saved ?? opened);
	});
	/** Whether its own form is being sent, which is no loss. */
	let sending = false;

	onMount(() => {
		const send = () => (sending = true);
		input?.form?.addEventListener('submit', send);
		return () => input?.form?.removeEventListener('submit', send);
	});

	$effect(() => {
		if (!underway) return;
		const hold = (event: BeforeUnloadEvent) => {
			if (sending) return;
			const kept = keptAs && new URL(location.href).searchParams.get(keptAs);
			if (kept === (value ?? '').trim()) return;
			event.preventDefault();
		};
		window.addEventListener('beforeunload', hold);
		return () => window.removeEventListener('beforeunload', hold);
	});
	const described = $derived(
		[hint && `${id}-hint`, problem && `${id}-problem`].filter(Boolean).join(' ') || undefined,
	);

	const styles = stylex.create({
		label: {
			color: 'var(--foreground-strong)',
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
		},
		box: {
			paddingInlineStart: '0.75rem',
			paddingInlineEnd: '0.75rem',
		},
		/** A control at its end, as far from the end as from the top and the bottom. */
		ended: { paddingInlineEnd: `calc((2.5rem - 1.75rem) / 2 - ${borderWidth.hairline})` },
		/** Held behind the offer over it while it stands or glides, its caret too, till it lands. */
		hidden: { opacity: 0, caretColor: 'transparent' },
		/** Offered empty, its rule in dashes and its offer laid over the middle. */
		offered: { borderStyle: 'dashed' },
		offer: { color: 'var(--foreground-muted)', fontSize: fontSize.body },
		mono: { fontFamily: 'var(--font-mono)' },
		/** The value again, unseen, so the trail stands where the typing ends. */
		echo: { fontSize: fontSize.body, color: 'transparent' },
		trail: { color: 'var(--foreground-muted)' },
		hint: { color: 'var(--foreground-muted)', fontSize: fontSize.label },
		problem: { color: 'var(--status-critical)', fontSize: fontSize.label },
	});
</script>

<div class="flex min-w-0 flex-col gap-2">
	<!-- As wide as its words, so a press beside them on its line leaves the field. -->
	<Label.Root for={id} class={labelHidden ? 'sr-only' : framed('self-start', styles.label).class}>
		{label}
	</Label.Root>
	<div
		data-field
		onfocusin={() => (focused = true)}
		onfocusout={() => (focused = false)}
		onpointerdown={(event) => {
			// A press anywhere in the box is a press on the field, as a label's is.
			if (event.target !== input && !(event.target as Element).closest('button')) {
				event.preventDefault();
				input?.focus();
			}
		}}
		{...framed(
			'relative flex h-10 cursor-text items-center gap-2 rounded-field',
			box.frame,
			styles.box,
			end && styles.ended,
			focused && box.live,
			empty && styles.offered,
		)}
	>
		<span class="relative flex h-full min-w-0 grow">
			<input
				bind:this={input}
				bind:value
				{id}
				{...rest}
				placeholder={empty || gliding ? undefined : rest.placeholder}
				aria-describedby={described}
				aria-invalid={problem || invalid ? 'true' : undefined}
				{...framed(
					'h-full min-w-0 grow border-0 p-0',
					box.input,
					mono && styles.mono,
					(empty || gliding) && styles.hidden,
				)}
			/>
			{#if trail && !empty && (value ?? '') !== ''}<span
					aria-hidden="true"
					{...framed(
						'pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre',
						styles.echo,
						mono && styles.mono,
					)}
				>
					<span>{value ?? ''}</span><span {...stylex.attrs(styles.trail)}>{trail}</span>
				</span>{/if}
		</span>
		{#if end && !empty}{@render end()}{/if}
		{#if empty && vacant}<span
				transition:glide={{ to: () => input?.getBoundingClientRect().left ?? 0, off: !glides }}
				onoutrostart={() => (gliding = true)}
				onoutroend={() => (gliding = false)}
				aria-hidden="true"
				{...framed(
					'pointer-events-none absolute inset-0 flex items-center justify-center gap-2',
					styles.offer,
				)}
			>
				{@render vacant()}
			</span>{/if}
	</div>
	{#if hint}<p id="{id}-hint" {...stylex.attrs(styles.hint)}>{hint}</p>{/if}
	{#if problem}<p id="{id}-problem" role="alert" {...stylex.attrs(styles.problem)}>
			{problem}
		</p>{/if}
</div>
