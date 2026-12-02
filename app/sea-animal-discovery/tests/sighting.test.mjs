import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createSightingApi, validateSightingInput } from '../src/sighting/api-client.ts';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

const valid = { species_id: 'sp-001', sighting_date: '2026-11-29', notes: 'Near the pier.' };

test('validateSightingInput accepts a valid sighting', () => {
  assert.deepEqual(validateSightingInput(valid, new Date('2026-11-30T12:00:00Z')), {});
});

test('validateSightingInput reports missing and malformed fields', () => {
  assert.deepEqual(validateSightingInput({ species_id: ' ', sighting_date: 'tomorrow' }), {
    species_id: 'Choose a species.',
    sighting_date: 'Use the date format YYYY-MM-DD.',
  });
});

test('validateSightingInput rejects future, impossible, and overlong values', () => {
  assert.equal(
    validateSightingInput({ ...valid, sighting_date: '2026-12-01' }, new Date('2026-11-30'))
      .sighting_date,
    'The sighting date cannot be in the future.',
  );
  assert.equal(
    validateSightingInput({ ...valid, sighting_date: '2026-02-30' }).sighting_date,
    'Enter a real calendar date.',
  );
  assert.equal(validateSightingInput({ ...valid, notes: 'x'.repeat(501) }).notes,
    'Notes must be 500 characters or fewer.');
});

test('createSighting sends the authenticated sighting payload', async () => {
  let request;
  const api = createSightingApi(async (path, init) => {
    request = { path, init };
    return { id: 's-1', ...valid, user_id: 'u-1', notes: valid.notes };
  });

  await api.createSighting(valid);
  assert.equal(request.path, '/sightings');
  assert.equal(request.init.method, 'POST');
  assert.deepEqual(JSON.parse(request.init.body), valid);
});

test('listMySightings requests the signed-in user sightings endpoint', async () => {
  let request;
  const api = createSightingApi(async (path, init) => {
    request = { path, init };
    return [valid];
  });

  assert.deepEqual(await api.listMySightings(), [valid]);
  assert.equal(request.path, '/sightings/me');
  assert.equal(request.init, undefined);
});
