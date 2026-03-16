import { z } from 'zod';
// Factories disponibles para usar en tests
// import { getMockGradeResult, getMockUserProfile, getMockSessionEntry } from '@/lib/test-utils';

// Import schemas from API routes (we'll test them in isolation)
const GradeRequestSchema = z.object({
    userResponse: z.string().min(10, 'Response must be at least 10 characters'),
    scenario: z.string().optional().default('Executive business communication'),
    primeId: z.string().optional().default('general'),
    difficulty: z.enum(['Easy', 'Normal', 'Stress']).optional().default('Normal'),
    corporateNotebookId: z.string().optional(),
});

const CoachRequestSchema = z.object({
    primeId: z.string().optional().default('general'),
    tension: z.number().min(1).max(10).optional().default(5),
    messages: z.array(z.object({
        content: z.string().min(1, 'Message content is required'),
    })).optional().default([]),
    corporateNotebookId: z.string().optional(),
});

const HPASRequestSchema = z.object({
    persona: z.enum(['skeptic', 'devil', 'executive']).optional().default('skeptic'),
    tension: z.number().min(1).max(10).optional().default(5),
    history: z.array(z.object({
        role: z.enum(['user', 'adversary']),
        content: z.string(),
    })).optional().default([]),
    userMessage: z.string().min(1, 'User message is required'),
    role: z.string().optional(),
    industry: z.string().optional(),
});

describe('API Schema Validation', () => {
    describe('GradeRequestSchema', () => {
        it('should validate valid grade request', () => {
            const validData = {
                userResponse: 'This is a valid response with enough characters',
                scenario: 'Board meeting presentation',
                primeId: 'tech',
                difficulty: 'Stress' as const,
            };

            const result = GradeRequestSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it('should reject response shorter than 10 characters', () => {
            const invalidData = { userResponse: 'short' };

            const result = GradeRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.errors[0].path).toContain('userResponse');
            }
        });

        it('should use default values for optional fields', () => {
            const minimalData = { userResponse: 'Valid response text' };

            const result = GradeRequestSchema.safeParse(minimalData);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.scenario).toBe('Executive business communication');
                expect(result.data.primeId).toBe('general');
                expect(result.data.difficulty).toBe('Normal');
            }
        });

        it('should reject invalid difficulty values', () => {
            const invalidData = {
                userResponse: 'Valid response text',
                difficulty: 'Hard',
            };

            const result = GradeRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });
    });

    describe('CoachRequestSchema', () => {
        it('should validate valid coach request', () => {
            const validData = {
                primeId: 'finance',
                tension: 7,
                messages: [{ content: 'Hello coach' }],
                corporateNotebookId: 'nb-123',
            };

            const result = CoachRequestSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it('should reject tension outside 1-10 range', () => {
            const invalidLow = { tension: 0 };
            const invalidHigh = { tension: 11 };

            expect(CoachRequestSchema.safeParse(invalidLow).success).toBe(false);
            expect(CoachRequestSchema.safeParse(invalidHigh).success).toBe(false);
        });

        it('should reject messages with empty content', () => {
            const invalidData = {
                messages: [{ content: '' }],
            };

            const result = CoachRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });

        it('should use default values for optional fields', () => {
            const emptyData = {};

            const result = CoachRequestSchema.safeParse(emptyData);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.primeId).toBe('general');
                expect(result.data.tension).toBe(5);
                expect(result.data.messages).toEqual([]);
            }
        });
    });

    describe('HPASRequestSchema', () => {
        it('should validate valid HPAS request', () => {
            const validData = {
                persona: 'skeptic',
                tension: 8,
                history: [
                    { role: 'user' as const, content: 'First message' },
                    { role: 'adversary' as const, content: 'Response' },
                ],
                userMessage: 'My argument here',
                role: 'Engineer',
                industry: 'Tech',
            };

            const result = HPASRequestSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it('should reject invalid persona values', () => {
            const invalidData = { persona: 'friendly' };

            const result = HPASRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });

        it('should reject empty userMessage', () => {
            const invalidData = { userMessage: '' };

            const result = HPASRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });

        it('should reject invalid role in history', () => {
            const invalidData = {
                history: [{ role: 'bot', content: 'test' }],
                userMessage: 'hello',
            };

            const result = HPASRequestSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });

        it('should use default persona when not provided', () => {
            const minimalData = { userMessage: 'test' };

            const result = HPASRequestSchema.safeParse(minimalData);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.persona).toBe('skeptic');
                expect(result.data.tension).toBe(5);
            }
        });
    });
});
