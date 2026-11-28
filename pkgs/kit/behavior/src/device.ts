/**
 * The device a browser's user agent names, as "Chrome on macOS", the one reading both a notice's
 * Device and the Sessions page take; the empty string where it names neither part.
 */
export function deviceOf(agent: string): string {
	const browser = /Edg\//.test(agent)
		? 'Edge'
		: /Firefox\//.test(agent)
			? 'Firefox'
			: /Chrome\//.test(agent)
				? 'Chrome'
				: /Safari\//.test(agent)
					? 'Safari'
					: '';
	const system = /Android/.test(agent)
		? 'Android'
		: /iPhone|iPad/.test(agent)
			? 'iOS'
			: /Windows/.test(agent)
				? 'Windows'
				: /Macintosh/.test(agent)
					? 'macOS'
					: /Linux/.test(agent)
						? 'Linux'
						: '';
	return browser && system ? `${browser} on ${system}` : browser || system;
}
