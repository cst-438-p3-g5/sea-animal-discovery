import type { Sighting } from '../sighting/api-client';

export type AdminRequest = <T>(path: string, init?: RequestInit) => Promise<T>;

export type AdminUser = {
  id: string;
  email: string;
  display_name: string;
  role: 'user' | 'admin';
};

export function createAdminApi(apiRequest: AdminRequest) {
  return {
    listUsers() {
      return apiRequest<AdminUser[]>('/admin/users');
    },
    listUserSightings(userId: string) {
      return apiRequest<Sighting[]>(`/admin/users/${encodeURIComponent(userId)}/sightings`);
    },
    deleteUserSighting(userId: string, sightingId: string) {
      return apiRequest<void>(
        `/admin/users/${encodeURIComponent(userId)}/sightings/${encodeURIComponent(sightingId)}`,
        { method: 'DELETE' },
      );
    },
    deleteUser(userId: string) {
      return apiRequest<void>(`/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
    },
  };
}
