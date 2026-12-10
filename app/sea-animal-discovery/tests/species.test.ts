import { expect, test } from '@jest/globals';

import { createApiClient } from '../src/auth/api-client';
import { createSpeciesApi, describeError } from '../src/species/api-client';
import { mockFetch } from './fetch-mock';

const { apiRequest } = createApiClient('http://localhost:8080');
const { getSpecies, listSpecies } = createSpeciesApi(apiRequest);

const ochre = {
  id: 'sp-001',
  common_name: 'Ochre sea star',
  identification_details: 'Five thick arms.',
  habitat: 'Rocky intertidal zones.',
  conservation_information: 'Recovering.',
};

test('listSpecies requests the public catalog without a token', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/species');
    expect(init.headers.has('Authorization')).toBe(false);
    return Response.json([ochre]);
  });
  expect(await listSpecies()).toEqual([ochre]);
});

test('listSpecies returns an empty list when the catalog is empty', async () => {
  mockFetch(async () => Response.json([]));
  expect(await listSpecies()).toEqual([]);
});

test('getSpecies requests one profile and encodes the id', async () => {
  mockFetch(async (url) => {
    expect(url).toBe('http://localhost:8080/species/sp-001');
    return Response.json(ochre);
  });
  expect(await getSpecies('sp-001')).toEqual(ochre);
  const fetchMock = mockFetch(async (url) => {
    expect(url).toBe('http://localhost:8080/species/a%2Fb');
    return Response.json(ochre);
  });
  await getSpecies('a/b');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('getSpecies surfaces the API problem detail for a 404', async () => {
  mockFetch(async () => Response.json({ detail: 'No species with id sp-999.' }, { status: 404 }));
  await expect(getSpecies('sp-999')).rejects.toThrow(/No species with id sp-999/);
});

test('describeError shows API errors as-is and network failures in plain words', async () => {
  expect(describeError(new Error('Request failed (502).'))).toBe('Request failed (502).');
  mockFetch(async () => { throw new TypeError('Failed to fetch'); });
  const error = await listSpecies().catch((caught: unknown) => caught);
  expect(describeError(error)).toMatch(/Can't reach the server/);
});

test('describeError treats non-Error values as network failures', () => {
  expect(describeError('offline')).toMatch(/Can't reach the server/);
});
