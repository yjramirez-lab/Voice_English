/**
 * TypeScript Expert Patterns - Fluidez Profesional
 * Based on: typescript-expert skill
 * 
 * Implements:
 * - Branded types for domain primitives
 * - Result types for error handling
 * - Type guards for validation
 * - Strict type safety patterns
 */

// ============================================================================
// BRANDED TYPES - Domain Primitives
// ============================================================================

/**
 * Brand a primitive type with a nominal type marker
 * Prevents accidental mixing of semantically different strings/numbers
 */
declare const brand: unique symbol;

export type Brand<T, B> = T & { [brand]: B };

/**
 * Domain primitive types for Fluidez Profesional
 */
export type UserId = Brand<string, 'UserId'>;
export type SessionId = Brand<string, 'SessionId'>;
export type NotebookId = Brand<string, 'NotebookId'>;
export type PrimeId = Brand<string, 'PrimeId'>;

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type DifficultyLevel = 'basic' | 'intermediate' | 'advanced';
export type ModuleType = 'nds' | 'hpas' | 'written' | 'fundamentals' | 'simulation' | 'coach' | 'challenge';

/**
 * Helper functions for branded types
 */
export const createUserId = (id: string): UserId => id as UserId;
export const createSessionId = (id: string): SessionId => id as SessionId;
export const createNotebookId = (id: string): NotebookId => id as NotebookId;
export const createPrimeId = (id: string): PrimeId => id as PrimeId;

// ============================================================================
// RESULT TYPES - Error Handling
// ============================================================================

/**
 * Result type for operations that can fail
 * Forces explicit error handling
 */
export type Result<T, E = Error> = 
    | { ok: true; data: T }
    | { ok: false; error: E };

/**
 * Async Result for operations that can fail asynchronously
 */
export type AsyncResult<T, E = Error> = Promise<Result<T, E>>;

/**
 * Helper functions for Result types
 */
export const ok = <T>(data: T): Result<T, never> => ({ ok: true, data });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/**
 * Utility for unwrapping Results
 */
export function unwrapResult<T, E>(
    result: Result<T, E>,
    onError?: (error: E) => T
): T {
    if (result.ok) {
        return result.data;
    }
    if (onError) {
        return onError(result.error);
    }
    throw new Error('Attempted to unwrap an error result');
}

/**
 * Example usage in API routes
 */
export type APIResponse<T> = Result<T, APIError>;

export interface APIError {
    code: string;
    message: string;
    status: number;
    details?: Record<string, unknown>;
}

// ============================================================================
// TYPE GUARDS - Runtime Validation
// ============================================================================

/**
 * Type guard for GradeResult
 */
export interface GradeResult {
    score: number;
    cefrLevel: string;
    dimensions: {
        communication: { fluency: number; grammar: number; clarity: number; coherence: number };
        voice: { tone: number; confidence: number; volume: number; speed: number };
        professionalism: { organization: number; context: number; problemSolving: number };
        performance: { responseTime: number; adaptation: number; pressure: number };
    };
    corrections: Array<{ original: string; corrected: string; explanation: string }>;
    modelAnswer: string;
    coachNote: string;
}

export function isGradeResult(data: unknown): data is GradeResult {
    if (typeof data !== 'object' || data === null) return false;
    const obj = data as Record<string, unknown>;
    
    return (
        typeof obj.score === 'number' &&
        typeof obj.cefrLevel === 'string' &&
        typeof obj.dimensions === 'object' &&
        obj.dimensions !== null &&
        typeof obj.modelAnswer === 'string' &&
        typeof obj.coachNote === 'string' &&
        Array.isArray(obj.corrections)
    );
}

/**
 * Type guard for UserProfile
 */
export interface UserProfile {
    role: string | null;
    industry: string | null;
    contextPrime: string;
    corporateNotebookId?: string;
    difficulty: 'Easy' | 'Normal' | 'Stress';
    skills: string[];
    mri: number;
    cefr: string | null;
    metrics: {
        communication: number;
        voice: number;
        professionalism: number;
        performance: number;
    };
    activeGoals?: string[];
}

export function isUserProfile(data: unknown): data is UserProfile {
    if (typeof data !== 'object' || data === null) return false;
    const obj = data as Record<string, unknown>;
    
    return (
        typeof obj.contextPrime === 'string' &&
        typeof obj.difficulty === 'string' &&
        ['Easy', 'Normal', 'Stress'].includes(obj.difficulty as string) &&
        Array.isArray(obj.skills) &&
        typeof obj.mri === 'number'
    );
}

/**
 * Type guard for SessionEntry
 */
export interface SessionEntry {
    id: string;
    timestamp: string;
    module: ModuleType;
    profile: { role: string | null; industry: string | null; cefr: string | null };
    metrics: Record<string, number | string>;
    detailedMetrics?: Record<string, unknown>;
    transcript?: string;
    notes?: string;
}

export function isSessionEntry(data: unknown): data is SessionEntry {
    if (typeof data !== 'object' || data === null) return false;
    const obj = data as Record<string, unknown>;
    
    return (
        typeof obj.id === 'string' &&
        typeof obj.timestamp === 'string' &&
        typeof obj.module === 'string' &&
        ['nds', 'hpas', 'written', 'fundamentals', 'simulation', 'coach', 'challenge'].includes(obj.module as string)
    );
}

/**
 * Generic type guard for numeric ranges
 */
export function isInRange(value: unknown, min: number, max: number): value is number {
    return typeof value === 'number' && value >= min && value <= max;
}

/**
 * Type guard for non-empty strings
 */
export function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Make specific properties required
 */
export type RequireFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

/**
 * Make specific properties optional
 */
export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/**
 * Extract property types from an interface
 */
export type PropertyType<T, K extends keyof T> = T[K];

/**
 * Deep partial - makes all properties optional recursively
 */
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Readonly deep - makes all properties readonly recursively
 */
export type ReadonlyDeep<T> = {
    readonly [P in keyof T]: T[P] extends object ? ReadonlyDeep<T[P]> : T[P];
};

/**
 * Extract union member by property value
 */
export type ExtractByProperty<T, K extends keyof T, V extends T[K]> = T extends Record<K, V> ? T : never;

// ============================================================================
// EXAMPLES
// ============================================================================

/**
 * Example: Using branded types to prevent bugs
 */
export function getUserById(userId: UserId): Promise<UserProfile | null> {
    // Implementation would use userId safely
    // TypeScript prevents passing regular string
    console.log(`Fetching user: ${userId}`);
    return Promise.resolve(null);
}

// ✅ Correct usage
const userId = createUserId('user-123');
getUserById(userId);

// ❌ TypeScript error - prevents bugs
// getUserById('user-123'); // Error: Type 'string' is not assignable to type 'UserId'

/**
 * Example: Using Result types for error handling
 */
export async function fetchGradeResult(
    sessionId: SessionId
): AsyncResult<GradeResult, APIError> {
    try {
        const response = await fetch('/api/grade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
        });

        if (!response.ok) {
            return err({
                code: 'API_ERROR',
                message: `HTTP ${response.status}`,
                status: response.status,
            });
        }

        const data = await response.json();
        
        if (!isGradeResult(data)) {
            return err({
                code: 'INVALID_RESPONSE',
                message: 'Invalid grade result format',
                status: 500,
            });
        }

        return ok(data);
    } catch (error) {
        return err({
            code: 'NETWORK_ERROR',
            message: error instanceof Error ? error.message : 'Unknown error',
            status: 500,
        });
    }
}

/**
 * Example: Using type guards in API routes
 */
export async function handleGradeResponse(response: unknown): Promise<GradeResult> {
    if (!isGradeResult(response)) {
        throw new Error('Invalid grade response');
    }
    
    // TypeScript now knows response is GradeResult
    return response;
}

/**
 * Example: Combining patterns
 */
export interface VoiceSessionConfig {
    sessionId: SessionId;
    userId: UserId;
    primeId: PrimeId;
    difficulty: DifficultyLevel;
    cefrLevel: CEFRLevel;
}

export function createVoiceSessionConfig(
    sessionId: string,
    userId: string,
    primeId: string,
    difficulty: DifficultyLevel,
    cefrLevel: CEFRLevel
): Result<VoiceSessionConfig, ValidationError> {
    // Validate inputs
    if (!isNonEmptyString(sessionId)) {
        return err({ field: 'sessionId', message: 'Session ID is required' });
    }
    if (!isInRange(0, 10, 5)) { // Example validation
        return err({ field: 'difficulty', message: 'Invalid difficulty' });
    }

    return ok({
        sessionId: createSessionId(sessionId),
        userId: createUserId(userId),
        primeId: createPrimeId(primeId),
        difficulty,
        cefrLevel,
    });
}

interface ValidationError {
    field: string;
    message: string;
}
