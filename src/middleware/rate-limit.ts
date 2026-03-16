import { NextRequest, NextResponse } from 'next/server';
import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';

// Rate limiter configuration for different endpoints
const apiLimiter = new RateLimiterMemory({
    points: 100, // 100 requests
    duration: 60, // per 60 seconds
});

const gradeLimiter = new RateLimiterMemory({
    points: 20, // 20 requests (LLM-intensive)
    duration: 60,
});

const coachLimiter = new RateLimiterMemory({
    points: 30, // 30 requests (LLM-intensive)
    duration: 60,
});

const voiceLimiter = new RateLimiterMemory({
    points: 50, // 50 requests
    duration: 60,
});

// Map endpoints to their limiters
const limiterMap: Record<string, RateLimiterMemory> = {
    '/api/grade': gradeLimiter,
    '/api/coach': coachLimiter,
    '/api/voice': voiceLimiter,
};

/**
 * Get client identifier (IP address or fallback)
 */
function getClientId(req: NextRequest): string {
    // Try to get IP from various sources
    const forwarded = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfConnectingIp = req.headers.get('cf-connecting-ip');
    
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }
    if (realIp) {
        return realIp;
    }
    if (cfConnectingIp) {
        return cfConnectingIp;
    }
    
    // Fallback to anonymized identifier
    return 'anonymous';
}

/**
 * Rate limiting middleware for API routes
 */
export async function rateLimitMiddleware(
    req: NextRequest,
    next: () => Promise<NextResponse>
): Promise<NextResponse> {
    const { pathname } = req.nextUrl;
    
    // Skip rate limiting for non-API routes
    if (!pathname.startsWith('/api/')) {
        return next();
    }

    // Skip rate limiting for OPTIONS requests (CORS preflight)
    if (req.method === 'OPTIONS') {
        return next();
    }

    const clientId = getClientId(req);
    const limiter = limiterMap[pathname] || apiLimiter;

    try {
        await limiter.consume(clientId);
        return next();
    } catch (error) {
        if (error instanceof RateLimiterRes) {
            const retryAfter = Math.ceil(error.msBeforeNext / 1000);
            
            return NextResponse.json(
                {
                    error: 'Too many requests',
                    message: 'Rate limit exceeded. Please try again later.',
                    retryAfter,
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': retryAfter.toString(),
                        'X-RateLimit-Limit': limiter.points.toString(),
                        'X-RateLimit-Remaining': Math.max(0, limiter.points - error.consumedPoints).toString(),
                        'X-RateLimit-Reset': new Date(Date.now() + error.msBeforeNext).toISOString(),
                    },
                }
            );
        }
        
        // Unknown error - allow request but log
        console.error('[RateLimiter] Unknown error:', error);
        return next();
    }
}

/**
 * Helper to get current rate limit status
 */
export async function getRateLimitStatus(
    req: NextRequest
): Promise<{ remaining: number; limit: number; reset: number }> {
    const clientId = getClientId(req);
    const { pathname } = req.nextUrl;
    const limiter = limiterMap[pathname] || apiLimiter;

    try {
        const status = await limiter.get(clientId);
        return {
            remaining: status !== null ? Math.max(0, limiter.points - status.consumedPoints) : limiter.points,
            limit: limiter.points,
            reset: status !== null ? status.msBeforeNext : 0,
        };
    } catch {
        return {
            remaining: limiter.points,
            limit: limiter.points,
            reset: 0,
        };
    }
}
