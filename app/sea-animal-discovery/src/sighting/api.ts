import { apiRequest } from '../auth/api';
import { createSightingApi } from './api-client';

export type { Sighting, SightingInput, SightingUpdateInput, SightingValidation } from './api-client';
export { validateSightingInput } from './api-client';

export const { createSighting, listMySightings, updateSighting, deleteSighting } = createSightingApi(
  (path, init) => apiRequest(path, undefined, init),
);
