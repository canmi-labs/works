/** An error page's sentences, copied into src/error.html and held equal by src/error.test.ts. */
export const WORDS = {
	failed: 'Something went wrong',
	missing: 'This page could not be found',
	gone: 'This link has expired',
	mistake: 'If you think this is a mistake, write to',
	report: ['File a', 'report', 'or email'],
} as const;
