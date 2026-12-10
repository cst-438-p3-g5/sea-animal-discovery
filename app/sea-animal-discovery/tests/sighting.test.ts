import { expect, test } from '@jest/globals';

import { createSightingApi, validateSightingInput, type SightingRequest } from '../src/sighting/api-client';

const valid = { species_id: 'sp-001', sighting_date: '2026-11-29', notes: 'Near the pier.' };

type Captured = { path?: string; init?: RequestInit };

function recordingApi(response: unknown) {
  const captured: Captured = {};
  const request = (async (path: string, init?: RequestInit) => {
    captured.path = path;
    captured.init = init;
    return response;
  }) as SightingRequest;
  return { api: createSightingApi(request), captured };
}

test('validateSightingInput accepts a valid sighting', () => {
  expect(validateSightingInput(valid, new Date('2026-11-30T12:00:00Z'))).toEqual({});
});

test('validateSightingInput reports missing and malformed fields', () => {
  expect(validateSightingInput({ species_id: ' ', sighting_date: 'tomorrow' })).toEqual({
    species_id: 'Choose a species.',
    sighting_date: 'Use the date format YYYY-MM-DD.',
  });
});

test('validateSightingInput requires a sighting date', () => {
  expect(validateSightingInput({ ...valid, sighting_date: '  ' }).sighting_date).toBe('Enter the sighting date.');
});

test('validateSightingInput rejects future, impossible, and overlong values', () => {
  expect(validateSightingInput({ ...valid, sighting_date: '2026-12-01' }, new Date('2026-11-30')).sighting_date)
    .toBe('The sighting date cannot be in the future.');
  expect(validateSightingInput({ ...valid, sighting_date: '2026-02-30' }).sighting_date)
    .toBe('Enter a real calendar date.');
  expect(validateSightingInput({ ...valid, notes: 'x'.repeat(501) }).notes)
    .toBe('Notes must be 500 characters or fewer.');
});

test('validateSightingInput accepts notes at the 500-character limit and today as the date', () => {
  expect(validateSightingInput(
    { ...valid, sighting_date: '2026-11-30', notes: 'x'.repeat(500) },
    new Date('2026-11-30T12:00:00Z'),
  )).toEqual({});
});

test('createSighting sends the authenticated sighting payload', async () => {
  const { api, captured } = recordingApi({ id: 's-1', ...valid, user_id: 'u-1' });
  await api.createSighting(valid);
  expect(captured.path).toBe('/sightings');
  expect(captured.init?.method).toBe('POST');
  expect(JSON.parse(String(captured.init?.body))).toEqual(valid);
});

test('createSighting omits empty notes', async () => {
  const { api, captured } = recordingApi({});
  await api.createSighting({ species_id: 'sp-001', sighting_date: '2026-11-29', notes: '' });
  expect(JSON.parse(String(captured.init?.body))).toEqual({ species_id: 'sp-001', sighting_date: '2026-11-29' });
});

test('listMySightings requests the signed-in user sightings endpoint', async () => {
  const { api, captured } = recordingApi([valid]);
  expect(await api.listMySightings()).toEqual([valid]);
  expect(captured.path).toBe('/sightings/me');
  expect(captured.init).toBeUndefined();
});

test('updateSighting sends a PATCH request for the selected sighting', async () => {
  const { api, captured } = recordingApi(valid);
  await api.updateSighting('s-1', { sighting_date: '2026-11-30', notes: 'Updated note.' });
  expect(captured.path).toBe('/sightings/s-1');
  expect(captured.init?.method).toBe('PATCH');
  expect(JSON.parse(String(captured.init?.body))).toEqual({ sighting_date: '2026-11-30', notes: 'Updated note.' });
});

test('deleteSighting sends an authenticated DELETE request', async () => {
  const { api, captured } = recordingApi(undefined);
  await api.deleteSighting('s-1');
  expect(captured.path).toBe('/sightings/s-1');
  expect(captured.init?.method).toBe('DELETE');
});

test('sighting API errors propagate to the caller', async () => {
  const api = createSightingApi((async () => {
    throw new Error('You can only view or change your own sightings.');
  }) as SightingRequest);
  await expect(api.deleteSighting('s-2')).rejects.toThrow('You can only view or change your own sightings.');
});
