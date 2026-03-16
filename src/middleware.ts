import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Fluidez Profesional - Global Security Middleware
 * 
 * Responsibilities:
 * 1. Bypass static assets and internal Next.js requests.
 * 2. Authenticate requests using FLUIDEZ_ACCESS_KEY.
 * 3. Ensure Edge Runtime compatibility (no Node.js internal modules).
 */
export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 1. Bypass Rules (Early Exit)
    // Avoid interfering with static files, images, and system routes
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/static') ||
        pathname.startsWith('/public') ||
        pathname.includes('.') || // Matches favicon.ico, images, etc.
        pathname === '/api/health'
    ) {
        return NextResponse.next();
    }

    // 2. Authentication Logic
    const accessKey = request.headers.get('x-fluidez-key') || request.nextUrl.searchParams.get('key');
    const requiredKey = process.env.FLUIDEZ_ACCESS_KEY;

    // Skip if no key is configured OR if it's the default placeholder
    const isPlaceholder = !requiredKey || requiredKey === 'your_access_key_here' || requiredKey === '';

    if (!isPlaceholder && accessKey !== requiredKey) {
        // For API routes, return JSON
        if (pathname.startsWith('/api/')) {
            return NextResponse.json(
                { error: 'Unauthorized: Invalid x-fluidez-key' },
                { status: 401 }
            );
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
};
