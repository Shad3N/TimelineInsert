import { type NextRequest, NextResponse } from 'next/server';

/**
 * Hides the card admin demo with a real 404 unless `ADMIN_DEMO_ENABLED=true`. The check is
 * repeated here instead of imported, as proxy code should not rely on shared modules; the
 * admin layout and every admin action check the same flag again.
 */
export function proxy(_request: NextRequest) {
	if (process.env['ADMIN_DEMO_ENABLED'] !== 'true') {
		return new NextResponse(null, { status: 404 });
	}
	return NextResponse.next();
}

export const config = {
	matcher: ['/admin/cards/:path*']
};
