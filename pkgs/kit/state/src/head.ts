/**
 * The head's one script, made of parts an app lists in order, each run on its own, and what a test
 * holds it to. Moved from the console, spec/kit/state.md.
 */

/** One part of the head's script, for what the first frame would draw wrong were it run later. */
export interface HeadPart<A extends unknown[] = []> {
	name: string;
	/** What the first frame would draw wrong were the part run any later. */
	prevents: string;
	/** The part, given what the app hands every part, as the domain and the zone drawn in. */
	script(...args: A): string;
}

/** The head's one script, each of `parts` run on its own so one that fails stops none after it. */
export const headOf = <A extends unknown[]>(parts: readonly HeadPart<A>[], ...args: A): string =>
	parts.map((part) => `try{${part.script(...args)}}catch(e){}`).join('');

/** What a test hands `headProblems`, the app's sources as text, read by the test itself. */
export interface HeadSources<A extends unknown[]> {
	parts: readonly HeadPart<A>[];
	/** The app's `app.html`. */
	html: string;
	/** Every `.svelte` file of the app, by its path. */
	pages: readonly { path: string; text: string }[];
	/** How long the script may run to, in bytes. */
	budget: number;
	/** Each set of arguments the script is made with, the longest it may be among them. */
	samples: readonly A[];
}

/**
 * Each way the head strays from its rule, none where it keeps it: one script in `app.html`, the
 * parts', none in a page's head, each part named once and saying what it prevents, and the whole
 * parsing under its budget for every sample.
 */
export function headProblems<A extends unknown[]>(sources: HeadSources<A>): string[] {
	const { parts, html, pages, budget, samples } = sources;
	const problems: string[] = [];
	const scripts = html.match(/<script/g)?.length ?? 0;
	if (scripts !== 1 || !/<script>\s*%head\.script%\s*<\/script>/.test(html))
		problems.push('app.html runs another script than the head parts');
	for (const { path, text } of pages) {
		for (const head of text.match(/<svelte:head>[\s\S]*?<\/svelte:head>/g) ?? [])
			if (/<script|Tag\}/.test(head)) problems.push(`${path} runs a script in its head`);
	}
	const names = parts.map(({ name }) => name);
	for (const name of names.filter((one, at) => names.indexOf(one) !== at))
		problems.push(`${name} is named twice`);
	for (const part of parts)
		if (part.prevents.trim() === '') problems.push(`${part.name} prevents nothing it names`);
	for (const sample of samples) {
		const script = headOf(parts, ...sample);
		if (script.length > budget)
			problems.push(`the head runs ${script.length} bytes, past ${budget}`);
		try {
			new Function(script);
		} catch {
			problems.push('the head does not parse');
		}
	}
	return problems;
}
