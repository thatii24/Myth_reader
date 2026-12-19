const STORAGE_URL_KEY = "readinglife_backend_url";
const STORAGE_TOKEN_KEY = "readinglife_auth_token";
export const DEFAULT_BACKEND_URL = "http://127.0.0.1:8000";

export function getBackendUrl(): string {
  try {
    return (localStorage.getItem(STORAGE_URL_KEY) || DEFAULT_BACKEND_URL).replace(/\/+$/, "");
  } catch {
    return DEFAULT_BACKEND_URL;
  }
}

export function setBackendUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_URL_KEY, url.trim().replace(/\/+$/, "") || DEFAULT_BACKEND_URL);
  } catch {
    // ignore storage errors
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(STORAGE_TOKEN_KEY, token);
    else localStorage.removeItem(STORAGE_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${getBackendUrl()}${path.startsWith("/") ? path : "/" + path}`;
}

export interface MembershipBrief {
  id: string;
  plan_id: string;
  plan_slug: string | null;
  plan_name: string | null;
  status: "active" | "paused" | "expired" | "canceled";
  started_at: string;
  expires_at: string | null;
  auto_renew: boolean;
}

export interface MemberRecord {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: "admin" | "librarian" | "member";
  is_active: boolean;
  avatar_url: string | null;
  created_at: string;
  last_login_at: string | null;
  active_membership: MembershipBrief | null;
  books_started: number;
  books_completed: number;
  average_progress_percentage: number;
}

export interface MembershipPlanRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  max_books: number;
  ai_credits_per_month: number;
  duration_days: number;
  price_cents: number;
  features: string[];
  is_active: boolean;
}

export interface BackendBookRecord {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  description: string;
  total_pages: number;
  file_path: string | null;
  cover_path: string | null;
  file_url: string | null;
  cover_url: string | null;
  source_type: "upload" | "scan";
  created_by: string | null;
  created_at: string;
}

export interface ReadingProgressRecord {
  id: string;
  member_id: string;
  book_id: string;
  book_title: string | null;
  book_author: string | null;
  current_page: number;
  highest_page: number;
  total_pages: number;
  visited_pages_count: number;
  percentage: number;
  status: "not_started" | "reading" | "completed";
  total_reading_seconds: number;
  last_read_at: string | null;
  calculation_mode: "highest_page" | "unique_pages";
}

export interface LibraryStatsRecord {
  total_members: number;
  active_memberships: number;
  total_books: number;
  scanned_books: number;
  completed_books_count: number;
  average_completion_percentage: number;
  total_reading_seconds: number;
}

export interface BackendScanPage {
  id: string;
  session_id: string;
  page_order: number;
  original_url: string;
  enhanced_url: string | null;
  status: "raw" | "enhanced" | "failed";
  enhancement_provider: string | null;
  enhancement_notes: string;
  width: number | null;
  height: number | null;
}

export interface BackendScanSession {
  id: string;
  member_id: string;
  title: string;
  author: string;
  isbn: string | null;
  description: string;
  status: "draft" | "enhanced" | "forged";
  cover_url: string | null;
  cover_prompt: string | null;
  cover_provider: string | null;
  output_book_id: string | null;
  pages: BackendScanPage[];
  created_at: string;
}

export interface BackendAppSettings {
  library_name: string;
  default_membership_plan: string;
  auto_expire_memberships: boolean;
  progress_calculation_mode: "highest_page" | "unique_pages";
  scanner_default_dpi: number;
  scanner_auto_enhance: boolean;
  scanner_output_format: "pdf" | "pdfa";
  ai_provider: "openai" | "gemini" | "replicate";
  ai_enhance_model: string;
  ai_cover_model: string;
  ai_cover_style: string;
  openai_api_key_masked: string;
  gemini_api_key_masked: string;
  replicate_api_key_masked: string;
  has_openai_key: boolean;
  has_gemini_key: boolean;
  has_replicate_key: boolean;
  storage_dir: string;
  auto_lock_minutes: number;
  default_theme: "night-sea" | "parchment";
  updated_at: string;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${getBackendUrl()}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (typeof err?.detail === "string") detail = err.detail;
    } catch {
      // ignore json error
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string; service: string }>("/api/health"),

  auth: {
    login: async (identifier: string, password: string) => {
      const data = await request<{ access_token: string; member: MemberRecord }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      setAuthToken(data.access_token);
      return data;
    },
    register: async (payload: {
      email: string;
      username: string;
      full_name: string;
      password: string;
    }) => {
      const data = await request<{ access_token: string; member: MemberRecord }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAuthToken(data.access_token);
      return data;
    },
    me: () => request<MemberRecord>("/api/auth/me"),
    logout: () => setAuthToken(null),
  },

  members: {
    list: (search?: string) =>
      request<MemberRecord[]>(
        search ? `/api/members?search=${encodeURIComponent(search)}` : "/api/members"
      ),
    create: (payload: {
      email: string;
      username: string;
      full_name: string;
      password: string;
      role: "admin" | "librarian" | "member";
      plan_slug?: string;
    }) =>
      request<MemberRecord>("/api/members", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (
      memberId: string,
      payload: Partial<{
        full_name: string;
        role: "admin" | "librarian" | "member";
        is_active: boolean;
      }>
    ) =>
      request<MemberRecord>(`/api/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    remove: (memberId: string) =>
      request<{ status: string }>(`/api/members/${memberId}`, { method: "DELETE" }),
  },

  memberships: {
    listPlans: () => request<MembershipPlanRecord[]>("/api/memberships/plans"),
    assign: (payload: {
      member_id: string;
      plan_slug: string;
      auto_renew?: boolean;
      notes?: string;
    }) =>
      request("/api/memberships/assign", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (
      membershipId: string,
      payload: Partial<{ status: "active" | "paused" | "expired" | "canceled"; auto_renew: boolean }>
    ) =>
      request(`/api/memberships/${membershipId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    renew: (membershipId: string) =>
      request(`/api/memberships/${membershipId}/renew`, { method: "POST" }),
  },

  books: {
    list: () => request<BackendBookRecord[]>("/api/books"),
    create: (payload: {
      title: string;
      author: string;
      total_pages: number;
      description?: string;
      source_type?: "upload" | "scan";
    }) =>
      request<BackendBookRecord>("/api/books", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  progress: {
    list: (memberId?: string) =>
      request<ReadingProgressRecord[]>(
        memberId ? `/api/progress?member_id=${encodeURIComponent(memberId)}` : "/api/progress"
      ),
    update: (
      bookId: string,
      payload: {
        current_page: number;
        total_pages?: number;
        reading_seconds_delta?: number;
        calculation_mode?: "highest_page" | "unique_pages";
      },
      memberId?: string
    ) =>
      request<ReadingProgressRecord>(
        memberId
          ? `/api/progress/${bookId}?member_id=${encodeURIComponent(memberId)}`
          : `/api/progress/${bookId}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      ),
    stats: () => request<LibraryStatsRecord>("/api/progress/stats"),
  },

  scanner: {
    listSessions: () => request<BackendScanSession[]>("/api/scanner/sessions"),
    createSession: (payload: { title: string; author: string; description?: string }) =>
      request<BackendScanSession>("/api/scanner/sessions", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    uploadPages: (sessionId: string, files: File[]) => {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      return request<BackendScanSession>(`/api/scanner/sessions/${sessionId}/pages`, {
        method: "POST",
        body: form,
      });
    },
    enhance: (
      sessionId: string,
      payload: {
        lift_shadows?: boolean;
        sharpen_print?: boolean;
        grayscale?: boolean;
        provider?: "openai" | "gemini" | "replicate" | "local";
      }
    ) =>
      request<BackendScanSession>(`/api/scanner/sessions/${sessionId}/enhance`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    generateCover: (
      sessionId: string,
      payload: {
        prompt?: string;
        style?: string;
        provider?: "openai" | "gemini" | "replicate" | "local";
      }
    ) =>
      request<BackendScanSession>(`/api/scanner/sessions/${sessionId}/generate-cover`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    forgePdf: (
      sessionId: string,
      payload: { title?: string; author?: string; use_enhanced?: boolean; dpi?: number }
    ) =>
      request<BackendBookRecord>(`/api/scanner/sessions/${sessionId}/forge-pdf`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  settings: {
    get: () => request<BackendAppSettings>("/api/settings"),
    update: (
      payload: Partial<
        Omit<
          BackendAppSettings,
          | "openai_api_key_masked"
          | "gemini_api_key_masked"
          | "replicate_api_key_masked"
          | "has_openai_key"
          | "has_gemini_key"
          | "has_replicate_key"
          | "updated_at"
        > & {
          openai_api_key?: string;
          gemini_api_key?: string;
          replicate_api_key?: string;
        }
      >
    ) =>
      request<BackendAppSettings>("/api/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
  },
};
