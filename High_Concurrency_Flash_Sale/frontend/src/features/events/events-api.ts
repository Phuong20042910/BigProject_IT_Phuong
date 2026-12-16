import { backendRequest } from "@/lib/backend-api";

export type EventZone = { id: string; label: string; available: number; price: number };
export type ApiEvent = {
  id: string;
  title: string;
  starts_at: string;
  organization_id: string | null;
  artist: string | null;
  city: string | null;
  venue: string | null;
  max_quota: number;
  schedule?: string | null;
  description?: string | null;
  source_url?: string | null;
  registration_url?: string | null;
  admission?: string | null;
  zones: EventZone[];
};
export type ManagerOrganization = { id: string; name: string };
export type EventMetadata = { title: string; artist: string; city: string; venue: string; eventDate: string };
export type NewEvent = EventMetadata & {
  organizationId: string;
  gaPrice: number;
  gaStock: number;
  vipPrice: number;
  vipStock: number;
  maxQuota: number;
};

export function fetchEvents(year = "", signal?: AbortSignal) {
  const query = year ? `?${new URLSearchParams({ year })}` : "";
  return backendRequest<ApiEvent[]>(`/api/events${query}`, { signal });
}

export function fetchEvent(id: string, signal?: AbortSignal) {
  return backendRequest<ApiEvent>(`/api/events/${encodeURIComponent(id)}`, { signal });
}

export function fetchManagerOrganizations(token: string, signal?: AbortSignal) {
  return backendRequest<ManagerOrganization[]>("/api/admin/organizations", { token, signal });
}

export function fetchManagedEvents(token: string, organizationId: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ organizationId });
  return backendRequest<ApiEvent[]>(`/api/admin/events?${query}`, { token, signal });
}

export function createManagedEvent(token: string, body: NewEvent) {
  return backendRequest<ApiEvent>("/api/admin/events", { token, method: "POST", body });
}

export function updateManagedEvent(token: string, id: string, body: Partial<EventMetadata>) {
  return backendRequest<ApiEvent>(`/api/admin/events/${encodeURIComponent(id)}`, { token, method: "PATCH", body });
}
