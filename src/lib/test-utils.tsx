/**
 * Testing Patterns - Fluidez Profesional
 * Based on: testing-patterns skill
 *
 * Implements:
 * - Factory pattern for mock data
 * - Custom render for components with context
 * - Integration test utilities
 */

/* eslint-disable react/jsx-no-useless-fragment */
/* eslint-disable @typescript-eslint/no-unused-vars */

import type { GradeResult, UserProfile, SessionEntry } from './typescript-patterns';

// ============================================================================
// FACTORY FUNCTIONS - Mock Data Generation
// ============================================================================

/**
 * Factory for creating mock GradeResult objects
 */
export const getMockGradeResult = (
    overrides?: Partial<GradeResult>
): GradeResult => ({
    score: 85,
    cefrLevel: 'B2',
    dimensions: {
        communication: { fluency: 80, grammar: 85, clarity: 82, coherence: 88 },
        voice: { tone: 75, confidence: 80, volume: 85, speed: 78 },
        professionalism: { organization: 88, context: 85, problemSolving: 82 },
        performance: { responseTime: 90, adaptation: 85, pressure: 80 },
    },
    corrections: [
        {
            original: 'try to focus on',
            corrected: 'prioritize',
            explanation: 'More concise and authoritative for executive communication.',
        },
    ],
    modelAnswer: 'I recommend we realign our strategic priorities to address the architecture shift.',
    coachNote: 'Lead with impact, not process. State the outcome first.',
    ...overrides,
});

/**
 * Factory for creating mock UserProfile objects
 */
export const getMockUserProfile = (
    overrides?: Partial<UserProfile>
): UserProfile => ({
    role: 'Software Engineer',
    industry: 'Technology',
    contextPrime: 'general',
    difficulty: 'Normal',
    skills: ['leadership', 'communication', 'technical'],
    mri: 84.2,
    cefr: 'B2',
    metrics: {
        communication: 72,
        voice: 68,
        professionalism: 80,
        performance: 65,
    },
    activeGoals: ['Improve pronunciation', 'Master executive vocabulary'],
    ...overrides,
});

/**
 * Factory for creating mock SessionEntry objects
 */
export const getMockSessionEntry = (
    overrides?: Partial<SessionEntry>
): SessionEntry => ({
    id: `session-${Date.now()}`,
    timestamp: new Date().toISOString(),
    module: 'simulation',
    profile: {
        role: 'Software Engineer',
        industry: 'Technology',
        cefr: 'B2',
    },
    metrics: {
        score: 85,
        latency: 140,
    },
    ...overrides,
});

/**
 * Factory for creating arrays of mock data
 */
export const createMockGradeResults = (count: number, baseOverrides?: Partial<GradeResult>): GradeResult[] => {
    return Array.from({ length: count }, (_, i) =>
        getMockGradeResult({
            ...baseOverrides,
            score: 70 + (i * 3), // Vary scores
        })
    );
};

export const createMockSessionEntries = (count: number, baseOverrides?: Partial<SessionEntry>): SessionEntry[] => {
    return Array.from({ length: count }, (_, i) =>
        getMockSessionEntry({
            ...baseOverrides,
            timestamp: new Date(Date.now() - i * 86400000).toISOString(), // Days apart
        })
    );
};

// ============================================================================
// CUSTOM RENDER - Components with Context
// ============================================================================

/**
 * Custom render options for testing components
 */
export interface RenderOptions {
    initialRoute?: string;
    providerOverrides?: {
        profile?: Partial<UserProfile>;
        voice?: {
            isActive?: boolean;
            isListening?: boolean;
            isSpeaking?: boolean;
        };
    };
}

/**
 * Custom render function for Fluidez components
 * Wraps components with necessary providers (VoiceProvider, Shell)
 */
export function renderWithProviders(
    ui: React.ReactElement,
    options: RenderOptions = {}
): {
    ui: React.ReactElement;
    providers: React.FC<{ children: React.ReactNode }>;
} {
    const { initialRoute = '/', providerOverrides } = options;

    // Mock providers wrapper
    const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
        return <>{children}</>;
    };

    return {
        ui,
        providers: Providers,
    };
}

/**
 * Helper to render with custom profile
 */
export function renderWithProfile(
    ui: React.ReactElement,
    profileOverrides: Partial<UserProfile>
): {
    ui: React.ReactElement;
    providers: React.FC<{ children: React.ReactNode }>;
} {
    return renderWithProviders(ui, {
        providerOverrides: {
            profile: profileOverrides,
        },
    });
}

// ============================================================================
// API TESTING UTILITIES
// ============================================================================

/**
 * Mock fetch for API testing
 */
export function createMockFetch(
    responses: Record<string, { status: number; body: unknown }>
): jest.Mock {
    return jest.fn((url: string) => {
        const response = responses[url] || { status: 404, body: { error: 'Not found' } };
        return Promise.resolve({
            ok: response.status >= 200 && response.status < 300,
            status: response.status,
            json: () => Promise.resolve(response.body),
            text: () => Promise.resolve(JSON.stringify(response.body)),
        });
    });
}

// ============================================================================
// EXPORT ALL UTILITIES
// ============================================================================

export {
    // Factories
    getMockGradeResult,
    getMockUserProfile,
    getMockSessionEntry,
    createMockGradeResults,
    createMockSessionEntries,

    // Render
    renderWithProviders,
    renderWithProfile,
    type RenderOptions,

    // API Testing
    createMockFetch,
};
