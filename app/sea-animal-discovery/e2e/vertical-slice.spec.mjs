import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoSeriousAccessibilityViolations(page) {
  const results = await new AxeBuilder({ page }).analyze();
  const seriousViolations = results.violations.filter(({ impact }) =>
    impact === 'serious' || impact === 'critical');
  expect(seriousViolations, JSON.stringify(seriousViolations, null, 2)).toEqual([]);
}

function yesterday() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function testNote() {
  return `Playwright vertical slice sighting ${Date.now()}`;
}

test('browse, sign in, create a sighting, and view My Sightings', async ({ page }) => {
  await page.goto('/species');
  await expect(page.getByText('Meet the species', { exact: true })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByRole('link', { name: /California sea hare/i }).click();
  await expect(page.getByRole('heading', { name: 'California sea hare' })).toBeVisible();
  await expect(page.getByText('Sign in to record this species.')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByRole('link', { name: 'Discover' }).click();
  await page.getByLabel('Username').fill('testuser');
  await page.getByLabel('Password').fill('tidepool123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Welcome back, Test User')).toBeVisible();

  await page.goBack();
  await expect(page.getByText('Meet the species', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /California sea hare/i }).click();
  await page.getByLabel('Sighting date').fill(yesterday());
  const note = testNote();
  await page.getByLabel('Notes').fill(note);
  await page.getByRole('button', { name: 'Save sighting' }).click();
  await expect(page.getByText('Sighting saved.')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByRole('link', { name: 'My Sightings' }).click();
  await expect(page.getByText('My sightings', { exact: true })).toBeVisible();
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
});
