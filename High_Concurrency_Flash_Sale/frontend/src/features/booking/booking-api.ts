import { backendRequest } from "@/lib/backend-api";
import { fetchEvents, type ApiEvent } from "@/features/events/events-api";
export type Order = {
  id: string;
  inventory_id: string;
  quantity: number;
  total: number;
  discount: number;
  expires_at: number;
  status: "PENDING_PAYMENT" | "PAID" | "EXPIRED_CANCELLED";
};
type Ticket = { id: string; title: string; checked_in_at: number | null; gate: string | null };
export type Promotion = { code: string; headline: string; discount: number; minimum: number; expires_at: number | null };

export function fetchPromotions(signal?: AbortSignal) {
  return backendRequest<Promotion[]>("/api/promotions", { signal });
}
export type BookingData = { events: ApiEvent[]; orders: Order[]; tickets: Ticket[]; promotions: Promotion[] };

export async function loadBooking(token?: string, signal?: AbortSignal): Promise<BookingData> {
  const [events, promotions, orders, tickets] = await Promise.all([
    fetchEvents("", signal),
    fetchPromotions(signal),
    token ? backendRequest<Order[]>("/api/orders", { token, signal }) : [],
    token ? backendRequest<Ticket[]>("/api/tickets", { token, signal }) : [],
  ]);
  return { events, promotions, orders, tickets };
}

