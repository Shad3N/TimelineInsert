'use client';

import { FillButton } from '@/components/buttons/fill-button';
import { Cookie } from '@/components/ornaments/symbols/cookie';
import { InkDialog } from '@/components/overlays/ink-dialog';
import {
	answerCookie,
	dismissCookieDialog,
	useIsCookieDialogOpen
} from '@/game/cookie-consent';

const projectUrl = 'https://github.com/Shad3N/TimelineInsert';
const contactUrl = 'https://github.com/Shad3N';

function ExternalLink({ href, children }: { href: string; children: string }) {
	return (
		<a
			className="underline"
			href={href}
			target="_blank"
			rel="noopener noreferrer"
		>
			{children}
		</a>
	);
}

/** Asks whether the game may save its progress in a cookie. */
export function CookieDialog() {
	return (
		<InkDialog
			open={useIsCookieDialogOpen()}
			onClose={dismissCookieDialog}
			title="Cookie for your game"
		>
			<Cookie className="float-right -mt-12 mr-10 size-9" />
			<p>
				This cookie only remembers your game progress on this device. It stores
				a random visitor ID and lasts 1 year. It does not track you, collect
				analytics or share data. Without it, a reload starts the game over.
			</p>
			<p className="text-ink-muted mt-3 text-sm">
				Respectfully, Students working on project:
				<br />
				<ExternalLink href={projectUrl}>{projectUrl}</ExternalLink>
				<br />
				<ExternalLink href={contactUrl}>Contact on GitHub</ExternalLink>
			</p>
			<div className="mt-4 flex justify-end gap-3">
				<FillButton variant="plain" onClick={() => answerCookie('declined')}>
					Decline cookie
				</FillButton>
				<FillButton variant="plain" onClick={() => answerCookie('accepted')}>
					Accept cookie
				</FillButton>
			</div>
		</InkDialog>
	);
}
