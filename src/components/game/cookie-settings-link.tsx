'use client';

import { openCookieDialog } from '@/game/cookie-consent';

/** A link that reopens the cookie dialog. */
export function CookieSettingsLink() {
	return (
		<button
			type="button"
			className="cursor-pointer underline"
			onClick={openCookieDialog}
		>
			Cookie settings
		</button>
	);
}
