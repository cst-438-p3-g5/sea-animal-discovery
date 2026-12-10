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

  // PRD-6: edit and then delete the sighting just created.
  const cardWith = (text) => page.locator('div')
    .filter({ has: page.getByText(text, { exact: true }) })
    .filter({ has: page.getByRole('button', { name: 'Edit' }) })
    .last();
  await cardWith(note).getByRole('button', { name: 'Edit' }).click();
  const editedNote = `${note} (edited)`;
  await page.getByLabel('Notes for California sea hare sighting').fill(editedNote);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(editedNote, { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await cardWith(editedNote).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(editedNote, { exact: true })).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);

  // PRD-2: update the display name, reject a blank one, then restore it.
  await page.getByRole('link', { name: 'Discover' }).click();
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Display name').fill('   ');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Enter a display name.')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByLabel('Display name').fill('Test Diver');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await expect(page.getByText('Welcome back, Test Diver')).toBeVisible();

  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Display name').fill('Test User');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Welcome back, Test User')).toBeVisible();
});
