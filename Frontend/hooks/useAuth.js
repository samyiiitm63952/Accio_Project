"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils";

const STORAGE_KEY = "krikbuzz_auth";

export function useAuth() {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token && parsed?.user) {
          setToken(parsed.token);
          setUser(parsed.user);
        }
      }
    } catch {
      // Ignore corrupted localStorage
    } finally {
      setReady(true);
    }
  }, []);

  const saveAuth = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ token: nextToken, user: nextUser })
      );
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

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return { token, user, ready, login, signup, logout };
}
