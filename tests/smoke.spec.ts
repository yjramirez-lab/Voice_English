import { test, expect } from '@playwright/test';

test.describe('Fluidez Profesional Smoke Tests', () => {

    test('Dashboard should load and display core navigation', async ({ page }) => {
        await page.goto('/');

        // Check for main title and sidebar
        await expect(page.locator('h1')).toContainText('FLUIDEZ PROFESIONAL');
        await expect(page.locator('nav')).toBeVisible();

        // Check for core cards
        await expect(page.getByText('Phase 01')).toBeVisible();
        await expect(page.getByText('Onboarding Pipeline')).toBeVisible();
    });

    test('Onboarding page should render scanning animation elements', async ({ page }) => {
        await page.goto('/onboarding');

        // Check for the neural scan animation container or text
        await expect(page.getByText('CV EXTRACTION')).toBeVisible();
        await expect(page.locator('.material-symbols-outlined', { hasText: 'search' })).toBeVisible();
    });

    test('Analysis Hub should display executive metrics', async ({ page }) => {
        await page.goto('/analysis');

        // Check for radar chart container and metrics
        await expect(page.getByText('Analysis Executive Hub')).toBeVisible();
        await expect(page.getByText('Authority Matrix')).toBeVisible();
        await expect(page.getByText('MRI Confidence Index')).toBeVisible();
    });

    test('Boss Challenge should render interrogation atmosphere', async ({ page }) => {
        await page.goto('/challenge');

        // Check for high-tension UI elements
        await expect(page.getByText('THE INTERROGATION')).toBeVisible();
        await expect(page.getByText('Accept Evaluation')).toBeVisible();
    });
});
