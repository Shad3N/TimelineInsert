import { afterEach, describe, expect, it, vi } from 'vitest';

import {
	AdminDemoDisabledError,
	assertAdminDemoEnabled,
	isAdminDemoEnabled
} from '@/admin/access';

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('isAdminDemoEnabled', () => {
	it('is on only for the exact value "true"', () => {
		expect(isAdminDemoEnabled({ ADMIN_DEMO_ENABLED: 'true' })).toBe(true);
		expect(isAdminDemoEnabled({ ADMIN_DEMO_ENABLED: '1' })).toBe(false);
		expect(isAdminDemoEnabled({ ADMIN_DEMO_ENABLED: 'TRUE' })).toBe(false);
		expect(isAdminDemoEnabled({})).toBe(false);
	});

	it('reads the process environment by default', () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', 'true');
		expect(isAdminDemoEnabled()).toBe(true);
	});
});

describe('assertAdminDemoEnabled', () => {
	it('throws when the demo is off', () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', '');
		expect(() => assertAdminDemoEnabled()).toThrow(AdminDemoDisabledError);
	});

	it('passes when the demo is on', () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', 'true');
		expect(() => assertAdminDemoEnabled()).not.toThrow();
	});
});
