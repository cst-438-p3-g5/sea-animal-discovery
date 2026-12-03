export type SightingRequest = <T>(path: string, init?: RequestInit) => Promise<T>;

export type Sighting = {
  id: string;
  user_id: string;
  species_id: string;
  sighting_date: string;
  notes: string | null;
};

export type SightingInput = {
  species_id: string;
  sighting_date: string;
  notes?: string;
};

export type SightingUpdateInput = {
  sighting_date?: string;
  notes?: string;
};

export type SightingValidation = {
  species_id?: string;
  sighting_date?: string;
  notes?: string;
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function validateSightingInput(input: SightingInput, today = new Date()) {
  const errors: SightingValidation = {};
  const speciesId = input.species_id.trim();
  const date = input.sighting_date.trim();

  if (!speciesId) errors.species_id = 'Choose a species.';

  if (!date) {
    errors.sighting_date = 'Enter the sighting date.';
  } else if (!datePattern.test(date)) {
    errors.sighting_date = 'Use the date format YYYY-MM-DD.';
  } else {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      errors.sighting_date = 'Enter a real calendar date.';
    } else if (date > today.toISOString().slice(0, 10)) {
      errors.sighting_date = 'The sighting date cannot be in the future.';
    }
  }

  if (input.notes && input.notes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer.';
  }

  return errors;
}

export function createSightingApi(apiRequest: SightingRequest) {
  return {
    listMySightings() {
      return apiRequest<Sighting[]>('/sightings/me');
    },
    createSighting(input: SightingInput) {
      return apiRequest<Sighting>('/sightings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          species_id: input.species_id,
          sighting_date: input.sighting_date,
          ...(input.notes ? { notes: input.notes } : {}),
        }),
      });
    },
    updateSighting(id: string, input: SightingUpdateInput) {
      return apiRequest<Sighting>(`/sightings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
    },
    deleteSighting(id: string) {
      return apiRequest<void>(`/sightings/${encodeURIComponent(id)}`, { method: 'DELETE' });
    },
  };
}
