import { apiRequest } from '../auth/api';
import { createSightingApi } from './api-client';

export type { Sighting, SightingInput, SightingValidation } from './api-client';
export { validateSightingInput } from './api-client';

export const { createSighting, listMySightings } = createSightingApi(
  (path, init) => apiRequest(path, undefined, init),
);
