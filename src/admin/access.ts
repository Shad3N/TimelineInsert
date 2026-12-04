/**
 * Access to the card admin demo. There is no login yet, so the panel is off unless
 * `ADMIN_DEMO_ENABLED=true`; the real admin check replaces this module later.
 */

export class AdminDemoDisabledError extends Error {
	constructor() {
		super(
			'The card admin demo is turned off (ADMIN_DEMO_ENABLED is not "true")'
		);
		this.name = 'AdminDemoDisabledError';
	}
}

/** Whether the card admin demo is turned on. */
export function isAdminDemoEnabled(
	env: Record<string, string | undefined> = process.env
): boolean {
	return env['ADMIN_DEMO_ENABLED'] === 'true';
}

/** @throws {AdminDemoDisabledError} When the demo is turned off. */
export function assertAdminDemoEnabled(): void {
	if (!isAdminDemoEnabled()) {
		throw new AdminDemoDisabledError();
	}
}
