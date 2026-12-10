export type User = { id: string; email: string; display_name: string };
export type Session = { access_token: string; token_type: 'Bearer'; user: User };
export type GithubDeviceAuthorization = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
};
export type GithubDevicePoll = {
  status: 'authorization_pending' | 'slow_down' | 'authorized';
  interval: number | null;
  session: Session | null;
};

export const MAX_DISPLAY_NAME = 50;

/** Returns an error message for an invalid display name, or null when it can be saved. */
export function validateDisplayName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a display name.';
  if (trimmed.length > MAX_DISPLAY_NAME) return `Use ${MAX_DISPLAY_NAME} characters or fewer.`;
  return null;
}

export type ApiRequest = <T>(path: string, token?: string, init?: RequestInit) => Promise<T>;

export function createApiClient(apiUrl: string) {
  const apiRequest: ApiRequest = async <T>(path: string, token?: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${apiUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      throw new Error(problem?.detail ?? `Request failed (${response.status}).`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  };

  function exchangeGithubCode(code: string, verifier: string, redirectUri: string) {
    return apiRequest<Session>('/auth/github', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: redirectUri }),
    });
  }

  function startGithubDeviceFlow() {
    return apiRequest<GithubDeviceAuthorization>('/auth/github/device', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function pollGithubDeviceFlow(deviceCode: string) {
    return apiRequest<GithubDevicePoll>('/auth/github/device/poll', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_code: deviceCode }),
    });
  }

  function exchangeGoogleCode(code: string, verifier: string, redirectUri: string) {
    return apiRequest<Session>('/auth/google', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: redirectUri }),
    });
  }

  function exchangeGoogleNativeCode(code: string) {
    return apiRequest<Session>('/auth/google/native', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  }

  function signInAsTestUser(username: string, password: string) {
    return apiRequest<Session>('/auth/test', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  }

  function updateProfile(token: string, displayName: string) {
    return apiRequest<User>('/users/me', token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_name: displayName.trim() }),
    });
  }

  function deleteAccount(token: string) {
    return apiRequest<void>('/users/me', token, { method: 'DELETE' });
  }

  return {
    apiRequest,
    exchangeGithubCode,
    startGithubDeviceFlow,
    pollGithubDeviceFlow,
    exchangeGoogleCode,
    exchangeGoogleNativeCode,
    signInAsTestUser,
    updateProfile,
    deleteAccount,
  };
}
