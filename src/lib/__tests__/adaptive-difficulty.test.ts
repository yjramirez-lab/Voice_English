import { nextLevel } from '../adaptive-difficulty';

// Note: We can't easily test the file system functions, so we test the pure functions
describe('Adaptive Difficulty', () => {
    describe('nextLevel function', () => {
        it('should promote from basic to intermediate when avg > 85%', () => {
            const result = nextLevel('basic', 90);
            expect(result).toBe('intermediate');
        });

        it('should promote from intermediate to advanced when avg > 85%', () => {
            const result = nextLevel('intermediate', 86);
            expect(result).toBe('advanced');
        });

        it('should not promote from advanced (already max)', () => {
            const result = nextLevel('advanced', 95);
            expect(result).toBe('advanced');
        });

        it('should demote from advanced to intermediate when avg < 60%', () => {
            const result = nextLevel('advanced', 55);
            expect(result).toBe('intermediate');
        });

        it('should demote from intermediate to basic when avg < 60%', () => {
            const result = nextLevel('intermediate', 50);
            expect(result).toBe('basic');
        });

        it('should not demote from basic (already min)', () => {
            const result = nextLevel('basic', 30);
            expect(result).toBe('basic');
        });

        it('should stay at basic when avg between 60-85%', () => {
            expect(nextLevel('basic', 60)).toBe('basic');
            expect(nextLevel('basic', 75)).toBe('basic');
            expect(nextLevel('basic', 85)).toBe('basic');
        });

        it('should stay at intermediate when avg between 60-85%', () => {
            expect(nextLevel('intermediate', 60)).toBe('intermediate');
            expect(nextLevel('intermediate', 75)).toBe('intermediate');
            expect(nextLevel('intermediate', 85)).toBe('intermediate');
        });

        it('should stay at advanced when avg between 60-85%', () => {
            expect(nextLevel('advanced', 60)).toBe('advanced');
            expect(nextLevel('advanced', 75)).toBe('advanced');
            expect(nextLevel('advanced', 85)).toBe('advanced');
        });

        it('should handle boundary values correctly', () => {
            // Exactly 85% should stay (not promote)
            expect(nextLevel('basic', 85)).toBe('basic');
            // Exactly 60% should stay (not demote)
            expect(nextLevel('intermediate', 60)).toBe('intermediate');
            // 86% should promote
            expect(nextLevel('basic', 86)).toBe('intermediate');
            // 59% should demote
            expect(nextLevel('intermediate', 59)).toBe('basic');
        });
    });
});
