const localOrigin = 'https://timelineinsert.invalid';
const unsafePathCharacters = /[\\\p{Cc} ]/u;

export function safeReturnPath(value: unknown): string {
	if (
		typeof value !== 'string' ||
		!value.startsWith('/') ||
		value.startsWith('//') ||
		unsafePathCharacters.test(value)
	) {
		return '/';
	}

	try {
		const url = new URL(value, localOrigin);
		const path = decodeURIComponent(url.pathname);
		if (
			url.origin !== localOrigin ||
			path.startsWith('//') ||
			path.includes('\\') ||
			path.replace(/\/+$/, '') === '/sign-in'
		) {
			return '/';
		}

		return url.pathname + url.search + url.hash;
	} catch {
		return '/';
	}
}

export function signInHref(returnTo: string): string {
	const search = new URLSearchParams({ returnTo: safeReturnPath(returnTo) });
	return `/sign-in?${search}`;
}
