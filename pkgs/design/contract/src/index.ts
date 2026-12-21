/**
 * The contract's names, by group: every style gives each a value in light and in dark, and a
 * component reads these and no color of its own. See works' spec/design/styles.md.
 */
export const CONTRACT = [
	{
		group: 'background',
		names: [
			'--background-base',
			'--background-surface',
			'--background-neutral',
			'--background-scrim',
			'--background-sheer',
			'--background-opened',
			'--background-floating',
		],
	},
	{ group: 'border', names: ['--border-subtle', '--border-default', '--border-strong'] },
	{
		group: 'foreground',
		names: [
			'--foreground-subtle',
			'--foreground-muted',
			'--foreground-default',
			'--foreground-strong',
			'--foreground-on-status',
			'--foreground-on-warning',
		],
	},
	{
		group: 'interaction',
		names: [
			'--interaction-subtle',
			'--interaction-muted',
			'--interaction-default',
			'--interaction-strong',
			'--interaction-focus',
		],
	},
	{
		group: 'status',
		names: ['--status-success', '--status-info', '--status-warning', '--status-critical'],
	},
	{ group: 'mix', names: ['--mix-subtle', '--mix-muted', '--mix-default', '--mix-strong'] },
	{ group: 'shadow', names: ['--shadow-surface', '--shadow-floating', '--shadow-raised'] },
	{ group: 'opacity', names: ['--opacity-dimmed'] },
	{ group: 'font', names: ['--font-sans', '--font-mono', '--font-sans-cap-height'] },
] as const;

export type Group = (typeof CONTRACT)[number]['group'];
export type Name = (typeof CONTRACT)[number]['names'][number];
