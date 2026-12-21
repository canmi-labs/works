<script lang="ts">
	/**
	 * An action, filled in the strongest ink when it is the page's primary one and on the surface
	 * otherwise. bits-ui draws it, a link when it has an `href`. Whatever its tone, one that cannot
	 * be pressed is drawn one way, receding into the page with faint words, and answers no pointer.
	 */
	import * as stylex from '@stylexjs/stylex';
	import { Button } from 'bits-ui';
	import { framed } from '../../../styles/src/framed.js';
	import { REPEATED } from '../../../styles/src/selecting.js';
	import { duration, fontSize, fontWeight, pointer } from '../../../scale/src/scale.stylex.js';
	import { Held, underWay } from './held.svelte.js';

	let {
		variant = 'secondary',
		size = 'regular',
		nested = false,
		wide = false,
		armed,
		perilous = false,
		unready = false,
		...rest
	}: Button.RootProps & {
		/**
		 * `danger` for an action that cannot be undone, laid solid in critical, `warning` for one asked
		 * about before it is done, laid solid in warning, and `success` for the one that affirms, the
		 * surface's own ringed in success; `quiet` for one a row keeps in reserve, its words alone.
		 */
		variant?: 'primary' | 'secondary' | 'danger' | 'warning' | 'success' | 'quiet';
		/**
		 * `small` for a card's lesser action, `compact` for the one action a list's row shows bare, its
		 * words' own height, spec/design/components.md.
		 */
		size?: 'regular' | 'small' | 'compact';
		/**
		 * Sitting in its container's corner, so its corner is concentric with the container's, a plain
		 * arc, or the squircle's curve where `squircle`.
		 */
		nested?: boolean | 'squircle';
		/** The width of what holds it, as a card's actions are. */
		wide?: boolean;
		/** Asking a second press, its words alone turned to the tone, by ./confirm-words.svelte. */
		armed?: 'warning' | 'critical';
		/** A quiet one that destroys, its words turned critical under a pointer, its wash as ever. */
		perilous?: boolean;
		/**
		 * Drawn as one that cannot be pressed though it still takes a press, so the page can say why
		 * to a touch that never sees the pointer refused, as an empty field ringed.
		 */
		unready?: boolean;
	} = $props();

	/** A press whose handler answers with an act holds the button as it is until the act settles. */
	const held = new Held();
	const press: Button.RootProps['onclick'] = (event) => {
		if (held.holding) {
			event.preventDefault();
			return;
		}
		const answer = (rest.onclick as ((event: MouseEvent) => unknown) | null | undefined)?.(event);
		if (underWay(answer)) void held.hold(answer);
	};

	const styles = stylex.create({
		base: {
			height: '2.5rem',
			paddingInline: '1rem',
			fontSize: fontSize.body,
			fontWeight: fontWeight.medium,
			cursor: 'pointer',
			transitionProperty: 'color, background-color, border-color',
			transitionDuration: duration.base,
		},
		small: { height: '2rem', paddingInline: '0.75rem', fontSize: fontSize.label },
		compact: { height: '1.5rem', paddingInline: '0.5rem', fontSize: fontSize.label },
		wide: { width: '100%' },
		primary: {
			backgroundColor: {
				default: 'var(--foreground-strong)',
				// The ink thinned under the pointer, a muted share of what is behind it let through.
				':hover': {
					default: null,
					[pointer.fine]:
						'color-mix(in oklab, var(--foreground-strong), transparent var(--mix-muted))',
				},
				':active': 'color-mix(in oklab, var(--foreground-strong), transparent var(--mix-muted))',
			},
			borderColor: 'transparent',
			color: 'var(--background-base)',
		},
		danger: {
			backgroundColor: {
				default: 'var(--status-critical)',
				':hover': {
					default: null,
					[pointer.fine]:
						'color-mix(in oklab, var(--status-critical), transparent var(--mix-muted))',
				},
				':active': 'color-mix(in oklab, var(--status-critical), transparent var(--mix-muted))',
			},
			borderColor: 'transparent',
			color: 'var(--foreground-on-status)',
		},
		// The secondary's surface and wash, its rule alone in success, as a refused field is ringed.
		success: {
			backgroundColor: 'var(--background-surface)',
			backgroundImage: {
				default: 'none',
				':hover': {
					default: null,
					[pointer.fine]: 'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
				},
				':active': 'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
			},
			borderColor: 'var(--status-success)',
			color: 'var(--foreground-strong)',
		},
		warning: {
			backgroundColor: {
				default: 'var(--status-warning)',
				':hover': {
					default: null,
					[pointer.fine]:
						'color-mix(in oklab, var(--status-warning), transparent var(--mix-muted))',
				},
				':active': 'color-mix(in oklab, var(--status-warning), transparent var(--mix-muted))',
			},
			borderColor: 'transparent',
			color: 'var(--foreground-on-warning)',
		},
		// The wash laid over its own surface, so it reads alike on any ground, spec/design/styles.md.
		secondary: {
			backgroundColor: 'var(--background-surface)',
			backgroundImage: {
				default: 'none',
				':hover': {
					default: null,
					[pointer.fine]: 'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
				},
				':active': 'linear-gradient(var(--interaction-subtle), var(--interaction-subtle))',
			},
			borderColor: 'var(--border-default)',
			color: 'var(--foreground-strong)',
		},
		/** The tone's words on the ground as it was; yellow is deepened toward the ink on light. */
		warningWords: {
			color: {
				default: 'var(--status-warning)',
				':is([data-theme=light] *)':
					'color-mix(in oklab, var(--status-warning), var(--foreground-strong) var(--mix-strong))',
			},
		},
		criticalWords: { color: 'var(--status-critical)' },
		/** Critical words under a pointer alone, the quiet wash laid as on any quiet one. */
		perilous: {
			color: {
				default: null,
				':hover': { default: null, [pointer.fine]: 'var(--status-critical)' },
				':active': 'var(--status-critical)',
			},
		},
		/**
		 * Not to be pressed, the same for every tone and still under a pointer, on the card's own
		 * ground in its plain rule and muted words, so it stands on a washed foot as on a card.
		 */
		still: {
			backgroundColor: 'var(--background-surface)',
			backgroundImage: 'none',
			borderColor: 'var(--border-default)',
			color: 'var(--foreground-muted)',
			cursor: 'not-allowed',
		},
		/** A quiet one not to be pressed, bare still, its words the faintest. */
		stillBare: {
			backgroundColor: 'transparent',
			borderColor: 'transparent',
			color: 'var(--foreground-subtle)',
			cursor: 'not-allowed',
		},
		// Washed under the pointer unless disabled, a link as well, which is never `:enabled`.
		quiet: {
			backgroundColor: {
				default: 'transparent',
				':hover:not(:disabled)': { default: null, [pointer.fine]: 'var(--interaction-subtle)' },
				':active:not(:disabled)': 'var(--interaction-subtle)',
			},
			borderColor: 'transparent',
			color: {
				default: 'var(--foreground-muted)',
				':hover:not(:disabled)': { default: null, [pointer.fine]: 'var(--foreground-strong)' },
				':active:not(:disabled)': 'var(--foreground-strong)',
			},
		},
	});
</script>

<Button.Root
	{...rest}
	{...framed(
		`inline-flex items-center justify-center gap-2 border whitespace-nowrap ${REPEATED} ${
			nested === 'squircle'
				? 'rounded-nested-squircle'
				: nested
					? 'rounded-nested'
					: size === 'compact'
						? 'rounded-chip'
						: size === 'small'
							? 'rounded-control'
							: 'rounded-field'
		}`,
		styles.base,
		styles[variant],
		size === 'small' && styles.small,
		size === 'compact' && styles.compact,
		wide && styles.wide,
		armed === 'warning' && styles.warningWords,
		armed === 'critical' && styles.criticalWords,
		perilous && styles.perilous,
		(rest.disabled || unready) && (variant === 'quiet' ? styles.stillBare : styles.still),
	)}
	aria-disabled={unready ? 'true' : rest['aria-disabled']}
	aria-busy={held.holding || undefined}
	onclick={press}
/>
