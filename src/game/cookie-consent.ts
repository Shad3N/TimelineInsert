import { useSyncExternalStore } from 'react';

import { forgetVisitor } from './game-actions';

export type CookieAnswer = 'accepted' | 'declined';

const storageKey = 'cookieAnswer';
const listeners = new Set<() => void>();
let isDialogOpen = false;

function notifyListeners() {
	listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function readAnswer() {
	return localStorage.getItem(storageKey) as CookieAnswer | null;
}

/** The answer of the player to the cookie question: `undefined` until the browser has read the device's storage, `null` while unanswered. */
export function useCookieAnswer() {
	return useSyncExternalStore(subscribe, readAnswer, () => undefined);
}

/** Whether the cookie dialog is showing. */
export function useIsCookieDialogOpen() {
	return useSyncExternalStore(
		subscribe,
		() => isDialogOpen,
		() => false
	);
}

export function openCookieDialog() {
	isDialogOpen = true;
	notifyListeners();
}

/** Stores the answer and closes the dialog. A decline also deletes the visitor cookie. Changing an earlier answer reloads the page so the game restarts under the new answer. */
export async function answerCookie(answer: CookieAnswer) {
	const previousAnswer = readAnswer();
	localStorage.setItem(storageKey, answer);
	isDialogOpen = false;
	notifyListeners();
	if (answer === 'declined') await forgetVisitor();
	if (previousAnswer && previousAnswer !== answer) location.reload();
}

/** Closes the dialog without a choice: an unanswered question counts as a decline, an answered one stays as it is. */
export function dismissCookieDialog() {
	if (readAnswer() === null) void answerCookie('declined');
	else {
		isDialogOpen = false;
		notifyListeners();
	}
}
