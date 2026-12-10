import { expect, test } from '@jest/globals';

import { createApiClient } from '../src/auth/api-client';
import { mockFetch } from './fetch-mock';

const {
  apiRequest,
  exchangeGithubCode,
  startGithubDeviceFlow,
  pollGithubDeviceFlow,
  exchangeGoogleCode,
  exchangeGoogleNativeCode,
  signInAsTestUser,
  deleteAccount,
} = createApiClient('http://localhost:8080');

const session = { access_token: 'app-jwt', token_type: 'Bearer', user: { id: '1' } };

test('code exchange sends PKCE data to API without a provider secret', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/github');
    expect(init.method).toBe('POST');
    expect(init.headers.get('Content-Type')).toBe('application/json');
    expect(init.headers.has('Authorization')).toBe(false);
    expect(JSON.parse(String(init.body))).toEqual({
      code: 'code', code_verifier: 'verifier', redirect_uri: 'http://localhost:8081',
    });
    return Response.json(session);
  });
  expect((await exchangeGithubCode('code', 'verifier', 'http://localhost:8081')).access_token).toBe('app-jwt');
});

test('authenticated requests send JWT and preserve other headers', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/users/me');
    expect(init.headers.get('Authorization')).toBe('Bearer app-jwt');
    expect(init.headers.get('Accept')).toBe('application/json');
    return Response.json({ id: '1' });
  });
  expect(await apiRequest('/users/me', 'app-jwt', { headers: { Accept: 'application/json' } })).toEqual({ id: '1' });
});

test('GitHub device flow requests a device code without a provider secret', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/github/device');
    expect(init.method).toBe('POST');
    expect(init.headers.has('Authorization')).toBe(false);
    return Response.json({
      device_code: 'device-code', user_code: 'ABCD-EFGH',
      verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 5,
    });
  });
  await expect(startGithubDeviceFlow()).resolves.toMatchObject({ user_code: 'ABCD-EFGH' });
});

test('GitHub device flow polls with the device code', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/github/device/poll');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ device_code: 'device-code' });
    return Response.json({ status: 'authorized', interval: 5, session });
  });
  await expect(pollGithubDeviceFlow('device-code')).resolves.toMatchObject({ status: 'authorized' });
});

test('Google code exchange uses the same PKCE API contract without a provider secret', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/google');
    expect(init.method).toBe('POST');
    expect(init.headers.get('Content-Type')).toBe('application/json');
    expect(init.headers.has('Authorization')).toBe(false);
    expect(JSON.parse(String(init.body))).toEqual({
      code: 'code', code_verifier: 'verifier', redirect_uri: 'http://localhost:8081',
    });
    return Response.json(session);
  });
  expect((await exchangeGoogleCode('code', 'verifier', 'http://localhost:8081')).access_token).toBe('app-jwt');
});

test('Google native exchange sends only the server authorization code', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/google/native');
    expect(init.method).toBe('POST');
    expect(init.headers.get('Content-Type')).toBe('application/json');
    expect(init.headers.has('Authorization')).toBe(false);
    expect(JSON.parse(String(init.body))).toEqual({ code: 'server-auth-code' });
    return Response.json(session);
  });
  expect((await exchangeGoogleNativeCode('server-auth-code')).access_token).toBe('app-jwt');
});

test('shows API problem detail and handles non-JSON failures', async () => {
  mockFetch(async () => Response.json({ detail: 'A verified email is required.' }, { status: 401 }));
  await expect(exchangeGithubCode('bad', 'verifier', 'http://localhost:8081')).rejects.toThrow(/A verified email is required/);
  mockFetch(async () => new Response('gateway unavailable', { status: 502 }));
  await expect(apiRequest('/users/me', 'expired')).rejects.toThrow(/Request failed \(502\)/);
});

test('falls back to the status code when a problem response has no detail', async () => {
  mockFetch(async () => Response.json({ title: 'Conflict' }, { status: 409 }));
  await expect(apiRequest('/auth/google', undefined, { method: 'POST' })).rejects.toThrow('Request failed (409).');
});

test('network failures reject with the original TypeError', async () => {
  mockFetch(async () => { throw new TypeError('Failed to fetch'); });
  await expect(apiRequest('/species')).rejects.toBeInstanceOf(TypeError);
});

test('test-user sign-in sends username and password to the local API', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/auth/test');
    expect(init.method).toBe('POST');
    expect(init.headers.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(init.body))).toEqual({ username: 'testuser', password: 'tidepool123' });
    return Response.json({ access_token: 'local-app-jwt', token_type: 'Bearer', user: { id: 'local-test-user' } });
  });
  expect((await signInAsTestUser('testuser', 'tidepool123')).access_token).toBe('local-app-jwt');
});

test('account deletion sends an authenticated DELETE request', async () => {
  mockFetch(async (url, init) => {
    expect(url).toBe('http://localhost:8080/users/me');
    expect(init.method).toBe('DELETE');
    expect(init.headers.get('Authorization')).toBe('Bearer app-jwt');
    return new Response(null, { status: 204 });
  });
  await expect(deleteAccount('app-jwt')).resolves.toBeUndefined();
});
