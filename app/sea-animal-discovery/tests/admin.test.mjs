import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAdminApi } from '../src/admin/api-client.ts';

test('listUsers requests the admin user collection', async () => {
  let request;
  const api = createAdminApi(async (path, init) => {
    request = { path, init };
    return [{ id: 'u-1', email: 'one@example.com', display_name: 'One', role: 'user' }];
  });

  assert.deepEqual(await api.listUsers(), [
    { id: 'u-1', email: 'one@example.com', display_name: 'One', role: 'user' },
  ]);
  assert.deepEqual(request, { path: '/admin/users', init: undefined });
});

test('listUserSightings encodes the selected user ID', async () => {
  let request;
  const api = createAdminApi(async (path, init) => {
    request = { path, init };
    return [];
  });

  assert.deepEqual(await api.listUserSightings('user/one'), []);
  assert.deepEqual(request, { path: '/admin/users/user%2Fone/sightings', init: undefined });
});

test('deleteUserSighting targets the selected user and sighting', async () => {
  let request;
  const api = createAdminApi(async (path, init) => {
    request = { path, init };
    return undefined;
  });

  await api.deleteUserSighting('user-1', 'sighting/1');
  assert.deepEqual(request, {
    path: '/admin/users/user-1/sightings/sighting%2F1',
    init: { method: 'DELETE' },
  });
});

test('deleteUser sends DELETE for only the selected user', async () => {
  let request;
  const api = createAdminApi(async (path, init) => {
    request = { path, init };
    return undefined;
  });

  await api.deleteUser('user/one');
  assert.deepEqual(request, { path: '/admin/users/user%2Fone', init: { method: 'DELETE' } });
});
