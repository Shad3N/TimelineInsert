import type { GameKind } from './types';

export class NoActivePuzzleError extends Error {
	constructor(readonly kind: Exclude<GameKind, 'archive'>) {
		super(`No published ${kind} puzzle is currently open.`);
		this.name = 'NoActivePuzzleError';
	}
}
