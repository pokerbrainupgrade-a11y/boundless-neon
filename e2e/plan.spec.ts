import { test, expect } from '@playwright/test';
import { setup } from './helpers';

test.describe('plan to the due date', () => {
  test('month tabs, this week on open, taper at the end, day pages past day 14', async ({ page }) => {
    // Sat Dec 5, 2026 noon Phoenix; season started Nov 28; due May 10
    await setup(page, { prenatalMode: true, dueDate: '2027-05-10', clearanceDate: '2026-11-01' }, '2026-11-28', '2026-12-05T19:00:00Z');
    await page.goto('/boundless-neon/#/schedule');
    await expect(page.getByText('runs to Mon, May 10 (24 weeks)')).toBeVisible();
    await expect(page.getByTestId('month-title')).toHaveText('December 2026');
    await expect(page.getByTestId('month-2026-12')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('week-2')).toHaveAttribute('data-current-week', 'true');
    await expect(page.getByTestId('day-8')).toHaveAttribute('data-state', 'current');
    await expect(page.getByTestId('day-8').getByTestId('main-effort')).toContainText('Super-Slow Strength');
    await expect(page.getByTestId('day-30')).toBeVisible();

    // May: taper weeks, ends on the due date
    await page.getByTestId('month-2027-05').click();
    await expect(page.getByTestId('month-title')).toHaveText('May 2027');
    await expect(page.getByTestId('day-164')).toBeVisible();
    await expect(page.getByTestId('day-165')).toHaveCount(0);
    await expect(page.locator('.week-h').first()).toContainText('TAPER');
    await expect(page.getByTestId('this-week')).toBeVisible();
    await page.getByTestId('this-week').click();
    await expect(page.getByTestId('month-title')).toHaveText('December 2026');

    // a day page past the first cycle
    await page.goto('/boundless-neon/#/schedule/150');
    await expect(page.getByTestId('day-preview')).toHaveAttribute('data-day', '150');
    await expect(page.getByTestId('day-preview')).toContainText('TAPER');
    await page.getByTestId('day-next').click();
    await expect(page.getByTestId('day-preview')).toHaveAttribute('data-day', '151');

    // Today keeps going past day 14 instead of ending the season
    await page.clock.setSystemTime(new Date('2026-12-20T19:00:00Z'));
    await page.goto('/boundless-neon/#/today');
    await page.reload();
    await expect(page.getByTestId('day-chip')).toHaveText('Day 23');
  });
});
