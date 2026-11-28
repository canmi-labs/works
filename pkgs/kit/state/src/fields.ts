/**
 * A preference cookie's parts, a first value then `name=value` fields joined by `&`, each part
 * encoded on its own so a zone's `/` or `+` reads as itself. The console's docs/browser.md.
 */

/** A cookie's value read whole, its first value where it has one and its fields by name. */
export interface Fields {
	first: string | undefined;
	fields: Record<string, string>;
}

/** `part` decoded, none where it is not encoded right. */
function decoded(part: string): string | undefined {
	try {
		return decodeURIComponent(part);
	} catch {
		return undefined;
	}
}

/** The cookie's value `raw` read as fields, the first part a value where it names no field. */
export function readFields(raw: string | undefined): Fields {
	const read: Fields = { first: undefined, fields: {} };
	if (!raw) return read;
	raw.split('&').forEach((part, index) => {
		const at = part.indexOf('=');
		if (at < 0) {
			if (index === 0) read.first = decoded(part);
			return;
		}
		const name = decoded(part.slice(0, at));
		const value = decoded(part.slice(at + 1));
		if (name && value !== undefined) read.fields[name] = value;
	});
	return read;
}

/**
 * The cookie's value holding `first` and every field given a value, in the order given, none
 * where it would hold nothing, so a preference at its default keeps no cookie.
 */
export function writeFields(
	first: string | undefined,
	fields: Record<string, string | undefined>,
): string | undefined {
	const parts = [
		...(first === undefined ? [] : [encodeURIComponent(first)]),
		...Object.entries(fields).flatMap(([name, value]) =>
			value === undefined ? [] : [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`],
		),
	];
	return parts.length > 0 ? parts.join('&') : undefined;
}
