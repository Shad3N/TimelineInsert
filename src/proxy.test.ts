import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { config, proxy } from '@/proxy';

afterEach(() => {
	vi.unstubAllEnvs();
});

const request = () => new NextRequest('http://localhost/admin/cards');

describe('proxy', () => {
	it('answers 404 for the admin pages when the demo is off', () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', '');
		expect(proxy(request()).status).toBe(404);
	});

	it('lets the request through when the demo is on', () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', 'true');
		expect(proxy(request()).headers.get('x-middleware-next')).toBe('1');
	});

	it('only runs for the card admin, leaving other admin pages alone', () => {
		expect(config.matcher).toEqual(['/admin/cards/:path*']);
	});
});
