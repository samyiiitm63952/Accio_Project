"use client";

import { useCallback, useSyncExternalStore } from "react";
import { apiFetch } from "@/lib/utils";

const STORAGE_KEY = "krikbuzz_auth";
const AUTH_EVENT = "krikbuzz-auth-change";
const EMPTY_AUTH = { token: null, user: null };

let cachedRaw = null;
let cachedParsed = EMPTY_AUTH;

function readAuthSnapshot() {
  if (typeof window === "undefined") return EMPTY_AUTH;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_AUTH;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed =
      parsed?.token && parsed?.user
        ? { token: parsed.token, user: parsed.user }
        : EMPTY_AUTH;
    return cachedParsed;
  } catch {
    return EMPTY_AUTH;
  }
}

function subscribeAuth(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_EVENT, callback);
  };
}

export function useAuth() {
  const { token, user } = useSyncExternalStore(
    subscribeAuth,
    readAuthSnapshot,
    () => EMPTY_AUTH
  );

  const saveAuth = useCallback((nextToken, nextUser) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ token: nextToken, user: nextUser })
      );
      window.dispatchEvent(new Event(AUTH_EVENT));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      saveAuth(data.token, data.user);
      return data;
    },
    [saveAuth]
  );

  const signup = useCallback(
    async ({ name, email, password }) => {
      const data = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: { name, email, password },
      });
      saveAuth(data.token, data.user);
      return data;
    },
    [saveAuth]
  );

  const updateProfile = useCallback(
    async (updates) => {
      if (!token) throw new Error("Sign in to update your profile");
      const data = await apiFetch("/api/auth/profile", {
        method: "PATCH",
        token,
        body: updates,
      });
      saveAuth(token, data.user);
      return data;
    },
    [token, saveAuth]
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(AUTH_EVENT));
    } catch {
      // Ignore
    }
  }, []);

  return { token, user, login, signup, updateProfile, logout };
}
