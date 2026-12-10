import { expect, test } from '@jest/globals';

import { createApiClient, MAX_DISPLAY_NAME, validateDisplayName } from '../src/auth/api-client';
import { mockFetch } from './fetch-mock';

const { updateProfile } = createApiClient('http://localhost:8080');

test('validateDisplayName accepts a trimmed name up to the limit', () => {
  expect(validateDisplayName('  Reef Explorer  ')).toBeNull();
  expect(validateDisplayName('x'.repeat(MAX_DISPLAY_NAME))).toBeNull();
});

test('validateDisplayName rejects blank and overlong names', () => {
  expect(validateDisplayName('   ')).toBe('Enter a display name.');
  expect(validateDisplayName('x'.repeat(MAX_DISPLAY_NAME + 1))).toBe('Use 50 characters or fewer.');
});

test('updateProfile sends an authenticated PATCH with the trimmed name', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/users/me');
    expect(init.method).toBe('PATCH');
    expect(init.headers.get('Authorization')).toBe('Bearer app-jwt');
    expect(init.headers.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(init.body))).toEqual({ display_name: 'Reef Explorer' });
    return Response.json({ id: 'u-1', email: 'diver@example.com', display_name: 'Reef Explorer' });
  });
  expect(await updateProfile('app-jwt', '  Reef Explorer ')).toEqual({
    id: 'u-1', email: 'diver@example.com', display_name: 'Reef Explorer',
  });
});

test('updateProfile surfaces the API validation detail', async () => {
  mockFetch(async () => Response.json(
    { type: '/problems/validation-error', detail: 'display_name must be 1 to 50 characters.' },
    { status: 400 },
  ));
  await expect(updateProfile('app-jwt', 'x')).rejects.toThrow('display_name must be 1 to 50 characters.');
});
