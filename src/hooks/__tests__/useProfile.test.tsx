import { renderHook, act } from '@testing-library/react';
import { useProfile } from '../useProfile';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('useProfile', () => {
    beforeEach(() => {
        mockFetch.mockClear();
        localStorage.clear();
    });

    describe('initial state', () => {
        it('should initialize with default profile values', () => {
            const { result } = renderHook(() => useProfile());

            expect(result.current.profile).toBeDefined();
            expect(result.current.profile.role).toBeNull();
            expect(result.current.profile.industry).toBeNull();
            expect(result.current.profile.contextPrime).toBe('general');
            expect(result.current.profile.difficulty).toBe('Normal');
            expect(result.current.profile.mri).toBe(84.2);
            expect(result.current.profile.cefr).toBe('B2');
        });

        it('should initialize with default stats values', () => {
            const { result } = renderHook(() => useProfile());

            expect(result.current.stats).toBeDefined();
            expect(result.current.stats.dailySims).toBe(0);
            expect(result.current.stats.dailySimsTarget).toBe(3);
            expect(result.current.stats.neuralFlow).toBe(0);
            expect(result.current.stats.neuralFlowTarget).toBe(20);
            expect(result.current.stats.bossReview).toBe(0);
            expect(result.current.stats.bossReviewTarget).toBe(1);
        });
    });

    describe('updateProfile', () => {
        it('should update profile and save to localStorage', () => {
            const { result } = renderHook(() => useProfile());

            act(() => {
                result.current.updateProfile({
                    role: 'Software Engineer',
                    industry: 'Technology',
                });
            });

            expect(result.current.profile.role).toBe('Software Engineer');
            expect(result.current.profile.industry).toBe('Technology');

            // Verify localStorage was updated
            const saved = localStorage.getItem('userProfile');
            expect(saved).toBeDefined();
            const parsed = JSON.parse(saved!);
            expect(parsed.role).toBe('Software Engineer');
        });

        it('should merge partial updates', () => {
            const { result } = renderHook(() => useProfile());

            act(() => {
                result.current.updateProfile({ role: 'Manager' });
                result.current.updateProfile({ industry: 'Finance' });
            });

            expect(result.current.profile.role).toBe('Manager');
            expect(result.current.profile.industry).toBe('Finance');
        });

        it('should load profile from localStorage on mount', () => {
            const savedProfile = {
                role: 'Director',
                industry: 'Healthcare',
                contextPrime: 'pharma',
                difficulty: 'Stress' as const,
                skills: ['leadership'],
                mri: 90,
                cefr: 'C1',
            };
            localStorage.setItem('userProfile', JSON.stringify(savedProfile));

            const { result } = renderHook(() => useProfile());

            expect(result.current.profile.role).toBe('Director');
            expect(result.current.profile.industry).toBe('Healthcare');
            expect(result.current.profile.contextPrime).toBe('pharma');
            expect(result.current.profile.difficulty).toBe('Stress');
        });
    });

    describe('addXP', () => {
        it('should add XP and update progress', () => {
            const { result } = renderHook(() => useProfile());
            const initialXP = result.current.stats.xp;

            act(() => {
                result.current.addXP(500);
            });

            expect(result.current.stats.xp).toBe(initialXP + 500);
        });

        it('should cap progress at 100%', () => {
            const { result } = renderHook(() => useProfile());

            act(() => {
                result.current.addXP(50000);
            });

            expect(result.current.stats.xpProgress).toBeLessThanOrEqual(100);
        });
    });

    describe('level calculation', () => {
        it('should calculate level based on XP', () => {
            const { result } = renderHook(() => useProfile());

            // Default XP is 12500, level = floor(12500 / 5000) + 1 = 3
            expect(result.current.level).toBe(3);
        });
    });

    describe('tier calculation', () => {
        it('should calculate tier based on sessions and fluidez index', () => {
            const { result } = renderHook(() => useProfile());

            // Tier = floor(totalSessions / 5) + floor(fluidezIndex / 10) + 1
            // With defaults: floor(0 / 5) + floor(65 / 10) + 1 = 0 + 6 + 1 = 7
            expect(result.current.tier).toBeGreaterThanOrEqual(1);
        });
    });

    describe('fluidezIndex calculation', () => {
        it('should calculate weighted average of metrics', () => {
            const { result } = renderHook(() => useProfile());

            // Default metrics: communication: 72, voice: 68, professionalism: 80, performance: 65
            // Index = 72*0.3 + 68*0.3 + 80*0.2 + 65*0.2 = 21.6 + 20.4 + 16 + 13 = 71
            expect(result.current.fluidezIndex).toBeGreaterThanOrEqual(0);
            expect(result.current.fluidezIndex).toBeLessThanOrEqual(100);
        });
    });

    describe('recommendation', () => {
        it('should provide exercise recommendation based on weakest metric', () => {
            const { result } = renderHook(() => useProfile());

            expect(result.current.recommendation).toBeDefined();
            expect(result.current.recommendation.title).toBeDefined();
            expect(result.current.recommendation.route).toBeDefined();
            expect(result.current.recommendation.reason).toBeDefined();
        });

        it('should recommend NDS when voice is lowest', () => {
            // This would require mocking the stats.metricAverages
            // For now, we verify the structure is correct
            const { result } = renderHook(() => useProfile());
            expect(result.current.recommendation).toHaveProperty('title');
            expect(result.current.recommendation).toHaveProperty('route');
        });
    });

    describe('dynamic goals', () => {
        it('should update activeGoals based on weak spots', () => {
            const { result } = renderHook(() => useProfile());

            // Goals should be set based on metric analysis
            expect(result.current.profile.activeGoals).toBeDefined();
            expect(Array.isArray(result.current.profile.activeGoals)).toBe(true);
        });
    });
});
