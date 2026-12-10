import { afterEach, jest } from '@jest/globals';

type FetchHandler = (url: string, init: RequestInit & { headers: Headers }) => Promise<Response>;

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

/** Replaces global fetch for one test; the original is restored after each test. */
export function mockFetch(handler: FetchHandler) {
  const fetchMock = jest.fn((input: RequestInfo | URL, init?: RequestInit) =>
    handler(String(input), init as RequestInit & { headers: Headers }));
  globalThis.fetch = fetchMock as typeof fetch;
  return fetchMock;
}
