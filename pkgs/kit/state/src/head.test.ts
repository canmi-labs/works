// The head's one script made of its parts, and every way it may stray from its rule named.
import { describe, expect, it } from 'vitest';
import { headOf, headProblems, type HeadPart } from './head.ts';

const PARTS: HeadPart<[string]>[] = [
	{ name: 'theme', prevents: 'a page in the theme not chosen', script: () => 'var a=1' },
	{
		name: 'zone',
		prevents: 'a date in the wrong zone',
		script: (zone) => `var z=${JSON.stringify(zone)}`,
	},
];

const HTML = '<head>\n<script>\n\t%head.script%\n</script>\n</head>';

describe('headOf', () => {
	it('runs each part on its own, in order', () => {
		expect(headOf(PARTS, 'UTC')).toBe('try{var a=1}catch(e){}try{var z="UTC"}catch(e){}');
	});
});

describe('headProblems', () => {
	const sources = {
		parts: PARTS,
		html: HTML,
		pages: [],
		budget: 1024,
		samples: [['UTC']] as [string][],
	};

	it('finds none in a head that keeps its rule', () => {
		expect(headProblems(sources)).toEqual([]);
	});

	it('names a second script, a page head running one, a part named twice and one too long', () => {
		expect(
			headProblems({
				...sources,
				html: `${HTML}<script>x()</script>`,
				pages: [{ path: 'a.svelte', text: '<svelte:head><script>y()</script></svelte:head>' }],
				parts: [...PARTS, { ...PARTS[0]!, prevents: ' ' }],
				budget: 10,
			}),
		).toEqual([
			'app.html runs another script than the head parts',
			'a.svelte runs a script in its head',
			'theme is named twice',
			'theme prevents nothing it names',
			'the head runs 70 bytes, past 10',
		]);
	});

	it('names a head that does not parse', () => {
		const broken: HeadPart<[string]> = {
			name: 'broken',
			prevents: 'nothing drawn',
			script: () => '}{',
		};
		expect(headProblems({ ...sources, parts: [broken] })).toContain('the head does not parse');
	});
});
