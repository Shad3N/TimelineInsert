'use client';

import { useEffect, useState } from 'react';

export type AsyncData<T> =
	| { status: 'loading' }
	| { status: 'success'; data: T }
	| { status: 'error'; message: string };

export function useAsyncData<T>(
	loadData: () => Promise<T>,
	errorMessage: string
): AsyncData<T> {
	const [state, setState] = useState<AsyncData<T>>({ status: 'loading' });

	useEffect(() => {
		let active = true;

		async function load() {
			try {
				const data = await loadData();
				if (active) setState({ status: 'success', data });
			} catch {
				if (active) setState({ status: 'error', message: errorMessage });
			}
		}

		void load();

		return () => {
			active = false;
		};
	}, [errorMessage, loadData]);

	return state;
}
