/**
 * The rows a reader chooses in a table, read back from where they are kept and dropped as rows
 * go, apart from the table drawing them. spec/design/components.md, "A list of data is a table".
 */

/** The keys kept chosen that still stand among `choosable`, once each, in the order kept. */
export function restoredChoice(kept: readonly string[], choosable: readonly string[]): string[] {
	const present = new Set(choosable);
	return [...new Set(kept)].filter((one) => present.has(one));
}

/** The keys chosen that no longer stand among `choosable`, to drop. */
export function goneFromChoice(chosen: Iterable<string>, choosable: readonly string[]): string[] {
	const present = new Set(choosable);
	return [...chosen].filter((one) => !present.has(one));
}

/** How the box choosing every row stands, ticked where all are chosen and mixed where some. */
export function wholeChoice(
	chosen: number,
	choosable: number,
): {
	checked: boolean;
	indeterminate: boolean;
} {
	return {
		checked: chosen > 0 && chosen === choosable,
		indeterminate: chosen > 0 && chosen < choosable,
	};
}
