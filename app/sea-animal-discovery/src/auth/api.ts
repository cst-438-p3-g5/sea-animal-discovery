import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { createApiClient } from './api-client';
export type { Session, User } from './api-client';
export type { GithubDeviceAuthorization, GithubDevicePoll } from './api-client';
export { MAX_DISPLAY_NAME, validateDisplayName } from './api-client';

const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
const defaultApiUrl = Platform.OS === 'web'
  ? 'http://localhost:8080'
  : `http://${metroHost ?? '10.0.2.2'}:8080`;
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
// Android emulators reach the host machine through 10.0.2.2, not localhost.
const androidApiUrl = Platform.OS === 'android'
  ? configuredApiUrl?.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/, '$110.0.2.2')
  : configuredApiUrl;
const apiUrl = androidApiUrl || defaultApiUrl;

export const {
  apiRequest,
  exchangeGithubCode,
  startGithubDeviceFlow,
  pollGithubDeviceFlow,
  exchangeGoogleCode,
  exchangeGoogleNativeCode,
  signInAsTestUser,
  updateProfile,
  deleteAccount,
} = createApiClient(apiUrl);
