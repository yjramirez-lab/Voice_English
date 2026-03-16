import { test, expect } from '@playwright/test';

/**
 * Fluidez Profesional E2E Test Suite
 * Comprehensive tests for all main modules
 */

test.describe('Fluidez Profesional E2E Tests', () => {

    // ==================== CORE PAGES ====================
    
    test.describe('Core Pages', () => {
        test('Dashboard should load with all key metrics', async ({ page }) => {
            await page.goto('/');

            // Check main elements
            await expect(page.locator('h1')).toContainText('FLUIDEZ');
            await expect(page.getByText('MRI Index')).toBeVisible();
            await expect(page.getByText('CEFR Rank')).toBeVisible();
            await expect(page.getByText('Daily Goals')).toBeVisible();
            
            // Check navigation
            await expect(page.getByText('Practice Hub')).toBeVisible();
            await expect(page.getByText('Analytics')).toBeVisible();
            await expect(page.getByText('AI Coach')).toBeVisible();
        });

        test('Analysis Hub should display metrics dashboard', async ({ page }) => {
            await page.goto('/analysis');

            await expect(page.getByText('Analysis')).toBeVisible();
            await expect(page.getByText('Authority Matrix')).toBeVisible();
            await expect(page.getByText('MRI')).toBeVisible();
        });

        test('AI Coach should be accessible', async ({ page }) => {
            await page.goto('/coach');

            await expect(page.getByText('AI Coach')).toBeVisible();
            await expect(page.getByText('Coach')).toBeVisible();
        });
    });

    // ==================== TRAINING MODULES ====================

    test.describe('Training Modules', () => {
        test('NDS Shadowing should load and display phrases', async ({ page }) => {
            await page.goto('/nds');

            await expect(page.getByText('Neural Dynamic Shadowing')).toBeVisible();
            await expect(page.getByText('Voice Shadowing')).toBeVisible();
            await expect(page.getByText('Listen')).toBeVisible();
            await expect(page.getByText('Repeat')).toBeVisible();
        });

        test('HPAS should load with persona selection', async ({ page }) => {
            await page.goto('/hpas');

            await expect(page.getByText('High-Pressure')).toBeVisible();
            await expect(page.getByText('Stress Protocol')).toBeVisible();
            
            // Check persona cards
            await expect(page.getByText('Skeptic')).toBeVisible();
            await expect(page.getByText("Devil's Advocate")).toBeVisible();
            await expect(page.getByText('Impatient')).toBeVisible();
        });

        test('Written Communications should load', async ({ page }) => {
            await page.goto('/written');

            await expect(page.getByText('Written')).toBeVisible();
        });

        test('Fundamentals should load', async ({ page }) => {
            await page.goto('/fundamentals');

            await expect(page.getByText('Fundamentals')).toBeVisible();
        });
    });

    // ==================== PRACTICE HUB ====================

    test.describe('Practice Hub (Simulation)', () => {
        test('Simulation should load with inbox tasks', async ({ page }) => {
            await page.goto('/simulation');

            await expect(page.getByText('Practice Hub')).toBeVisible();
            await expect(page.getByText('Inbox')).toBeVisible();
            
            // Check for task cards
            const taskCards = page.locator('[class*="rounded-3xl"]').first();
            await expect(taskCards).toBeVisible();
        });

        test('Should be able to select a task', async ({ page }) => {
            await page.goto('/simulation');
            
            // Click on first task card
            const firstTask = page.locator('button').first();
            await firstTask.click({ timeout: 5000 });
            
            // Wait for scenario to load
            await page.waitForTimeout(2000);
            
            // Check response area is visible
            const responseArea = page.locator('textarea').first();
            await expect(responseArea).toBeVisible();
        });
    });

    // ==================== WEEKLY BOSS ====================

    test.describe('Weekly Boss Challenge', () => {
        test('Challenge page should load interrogation UI', async ({ page }) => {
            await page.goto('/challenge');

            await expect(page.getByText('Interrogation')).toBeVisible();
            await expect(page.getByText('Weekly Boss')).toBeVisible();
            await expect(page.getByText('Accept Evaluation')).toBeVisible();
        });
    });

    // ==================== SETTINGS ====================

    test.describe('Settings & Notebooks', () => {
        test('Notebook settings should load', async ({ page }) => {
            await page.goto('/settings/notebooks');

            await expect(page.getByText('Master Sync')).toBeVisible();
            await expect(page.getByText('Notebook')).toBeVisible();
        });
    });

    // ==================== CONTEXT PRIME SWITCHING ====================

    test.describe('Context Prime Switching', () => {
        test('Should be able to switch context primes', async ({ page }) => {
            await page.goto('/');

            // Find prime selector buttons
            const primeButtons = page.locator('button').filter({ hasText: /Tech|Finance|Pharma|General/ });
            await expect(primeButtons.first()).toBeVisible();
        });
    });

    // ==================== DIFFICULTY MODES ====================

    test.describe('Difficulty Mode Selection', () => {
        test('Should display difficulty mode buttons', async ({ page }) => {
            await page.goto('/');

            await expect(page.getByText('Easy')).toBeVisible();
            await expect(page.getByText('Normal')).toBeVisible();
            await expect(page.getByText('Stress')).toBeVisible();
        });
    });

    // ==================== RESPONSIVE DESIGN ====================

    test.describe('Responsive Design', () => {
        test('Should work on mobile viewport', async ({ page }) => {
            await page.setViewportSize({ width: 375, height: 667 });
            await page.goto('/');

            await expect(page.locator('h1')).toContainText('FLUIDEZ');
        });

        test('Should work on tablet viewport', async ({ page }) => {
            await page.setViewportSize({ width: 768, height: 1024 });
            await page.goto('/');

            await expect(page.locator('h1')).toContainText('FLUIDEZ');
        });
    });

    // ==================== ERROR HANDLING ====================

    test.describe('Error Handling', () => {
        test('Should handle 404 pages gracefully', async ({ page }) => {
            const response = await page.goto('/non-existent-page-xyz');
            expect(response?.status()).toBe(404);
        });
    });

    // ==================== API ENDPOINTS ====================

    test.describe('API Endpoints Health Check', () => {
        test('Voice API should respond to health check', async ({ page }) => {
            const response = await page.request.get('/api/voice');
            expect(response.ok()).toBe(true);
        });

        test('Session log API should accept POST', async ({ page }) => {
            const response = await page.request.post('/api/session-log', {
                data: {
                    module: 'simulation',
                    metrics: { score: 85 },
                },
            });
            expect(response.ok()).toBe(true);
        });
    });
});
