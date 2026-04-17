const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json() as Promise<T>;
}

// --- Types ---

export interface Account {
  id: number;
  full_name: string;
  email: string;
  company_name: string;
  segment: string;
  health_status: string;
  created_at: string;
}

export interface Note {
  id: number;
  account_id: number;
  content: string;
  created_at: string;
}

export interface Ticket {
  id: number;
  account_id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
}

export interface AccountDetail extends Account {
  notes: Note[];
  tickets: Ticket[];
}

export interface SearchResult {
  account_id: number;
  full_name: string;
  email: string;
  company_name: string;
  segment: string;
  health_status: string;
  snippet: string | null;
}

// --- API calls ---

export const api = {
  accounts: (params?: { skip?: number; limit?: number; segment?: string; health_status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.skip !== undefined) qs.set("skip", String(params.skip));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    if (params?.segment) qs.set("segment", params.segment);
    if (params?.health_status) qs.set("health_status", params.health_status);
    const q = qs.toString();
    return request<Account[]>(`/api/accounts${q ? `?${q}` : ""}`);
  },

  account: (id: number) => request<AccountDetail>(`/api/accounts/${id}`),

  tickets: (params?: { skip?: number; limit?: number; status?: string; priority?: string; account_id?: number }) => {
    const qs = new URLSearchParams();
    if (params?.skip !== undefined) qs.set("skip", String(params.skip));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    if (params?.priority) qs.set("priority", params.priority);
    if (params?.account_id !== undefined) qs.set("account_id", String(params.account_id));
    const q = qs.toString();
    return request<Ticket[]>(`/api/tickets${q ? `?${q}` : ""}`);
  },

  search: (q: string) =>
    request<SearchResult[]>(`/api/search?q=${encodeURIComponent(q)}`),
};
