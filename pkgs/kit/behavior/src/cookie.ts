/**
 * A cookie as the page holds it, read the one way every reader in the page reads it, the script
 * before the first frame reading it alike in its own words.
 */

/** The cookie `name`, decoded, or nothing where it is absent or not encoded right. */
export function cookieValue(name: string): string | undefined {
	const match = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(document.cookie);
	if (!match) return undefined;
	try {
		return decodeURIComponent(match[1] ?? '');
	} catch {
		return undefined;
	}
}

/** The cookie `name` as the browser holds it, undecoded, for ../state/browser/fields.ts. */
export function cookieRaw(name: string): string | undefined {
	return new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(document.cookie)?.[1];
}
