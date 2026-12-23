import { API_BASE_URL } from "@/utils/data";

export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export async function apiFetch(path, options = {}) {
  const { token, headers, body, ...rest } = options;

  const finalHeaders = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers || {}),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body !== undefined && typeof body !== "string" ? JSON.stringify(body) : body,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
