import { expect, test } from '@jest/globals';

import { createAdminApi, type AdminRequest } from '../src/admin/api-client';

function recordingApi(response: unknown) {
  const captured: { path?: string; init?: RequestInit } = {};
  const request = (async (path: string, init?: RequestInit) => {
    captured.path = path;
    captured.init = init;
    return response;
  }) as AdminRequest;
  return { api: createAdminApi(request), captured };
}

test('listUsers requests the admin user collection', async () => {
  const users = [{ id: 'u-1', email: 'one@example.com', display_name: 'One', role: 'user' }];
  const { api, captured } = recordingApi(users);
  expect(await api.listUsers()).toEqual(users);
  expect(captured).toEqual({ path: '/admin/users', init: undefined });
});

test('listUserSightings encodes the selected user ID', async () => {
  const { api, captured } = recordingApi([]);
  expect(await api.listUserSightings('user/one')).toEqual([]);
  expect(captured).toEqual({ path: '/admin/users/user%2Fone/sightings', init: undefined });
});

test('deleteUserSighting targets the selected user and sighting', async () => {
  const { api, captured } = recordingApi(undefined);
  await api.deleteUserSighting('user-1', 'sighting/1');
  expect(captured).toEqual({ path: '/admin/users/user-1/sightings/sighting%2F1', init: { method: 'DELETE' } });
});

test('deleteUser sends DELETE for only the selected user', async () => {
  const { api, captured } = recordingApi(undefined);
  await api.deleteUser('user/one');
  expect(captured).toEqual({ path: '/admin/users/user%2Fone', init: { method: 'DELETE' } });
});

test('a non-admin caller sees the API 403 detail', async () => {
  const api = createAdminApi((async () => {
    throw new Error('Administrator access is required.');
  }) as AdminRequest);
  await expect(api.listUsers()).rejects.toThrow('Administrator access is required.');
});
