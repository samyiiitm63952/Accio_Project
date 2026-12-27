const normalizeApiUrl = (value) =>
  value.trim().replace(/\/+$/, "");

const normalizeWsUrl = (value, apiUrl) =>
  (value || apiUrl)
    .trim()
    .replace(/^http/i, "ws")
    .replace(/\/ws\/?$/i, "")
    .replace(/\/+$/, "");

export const API_BASE_URL = normalizeApiUrl(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3011"
);

export const NEXT_PUBLIC_WS_URL = normalizeWsUrl(
  process.env.NEXT_PUBLIC_WS_URL,
  API_BASE_URL
);
