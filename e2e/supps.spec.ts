import { test, expect } from '@playwright/test';
import { setup } from './helpers';
import { SEED } from '../tests/suppFixture';

test.describe('supplements', () => {
  test('import a list, check off, see the iron spacing warning, and Today summary', async ({ page }) => {
    // 3:00 PM Phoenix on Dec 5
    await setup(page, { prenatalMode: false }, '2026-11-28', '2026-12-05T22:00:00Z');
    await page.goto('/boundless-neon/#/supps');
    await expect(page.getByText('No supplement list yet.')).toBeVisible();
    await page.getByTestId('supp-import-input').setInputFiles({ name: 'list.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(SEED)) });

    await expect(page.getByTestId('supp-block-afternoon')).toBeVisible();
    // breakfast and afternoon are past their time and open
    await expect(page.getByTestId('due-breakfast')).toBeVisible();
    await expect(page.getByTestId('due-afternoon')).toBeVisible();
    await expect(page.getByTestId('due-dinner')).toHaveCount(0);

    // calcium early, then iron right after: warning, item still logged
    await page.getByTestId('supp-calcium').getByRole('checkbox').click();
    await expect(page.getByTestId('supp-calcium')).toHaveAttribute('data-state', 'taken');
    await page.getByTestId('supp-iron').getByRole('checkbox').click();
    await expect(page.getByTestId('spacing-warning')).toContainText('Iron and calcium compete');
    await expect(page.getByTestId('supp-iron')).toHaveAttribute('data-state', 'taken');
    await expect(page.getByTestId('due-afternoon')).toHaveCount(0);

    // every-other-day switch: tomorrow-style rest shows when started yesterday is not possible here, so just toggle on and off
    await page.getByTestId('supp-iron').locator('summary').click();
    await page.getByTestId('eod-iron').check();
    await expect(page.getByTestId('supp-iron')).toContainText('every other day');
    await page.getByTestId('eod-iron').uncheck();
    await expect(page.getByTestId('supp-iron')).not.toContainText('every other day');

    // survives a reload, and Today shows the summary
    await page.reload();
    await expect(page.getByTestId('supp-iron')).toHaveAttribute('data-state', 'taken');
    await page.goto('/boundless-neon/#/today');
    await expect(page.getByTestId('today-supps')).toContainText('2/5');
    await page.getByTestId('today-supps').click();
    await expect(page).toHaveURL(/#\/supps$/);
  });
});
