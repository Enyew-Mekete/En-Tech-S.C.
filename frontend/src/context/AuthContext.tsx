import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { AuthUser, PermissionAction, PermissionModule } from "../types";

const ALL_ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete"];

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  needsInitialSetup: boolean;
  smtpConfigured: boolean;
  loadingStatus: boolean;
  refreshAuthStatus: () => Promise<void>;
  setAuthenticatedSession: (token: string, user: AuthUser) => void;
  logout: () => void;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  hasPermission: (module: PermissionModule, action?: PermissionAction) => boolean;
  hasAnyModulePermission: (module: PermissionModule) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Keep Bearer token exclusively in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const [statusRes, sessionRes] = await Promise.all([
        fetch("/api/auth/status", { credentials: "include", headers: { Accept: "application/json" } }),
        fetch("/api/auth/session", { credentials: "include", headers: { Accept: "application/json" } }),
      ]);
      if (statusRes.ok && (statusRes.headers.get("content-type") || "").includes("application/json")) {
        const data = await statusRes.json();
        setNeedsInitialSetup(Boolean(data.needsInitialSetup));
        setSmtpConfigured(Boolean(data.smtpConfigured));
      }
      if (sessionRes.ok && (sessionRes.headers.get("content-type") || "").includes("application/json")) {
        const sessionData = await sessionRes.json();
        if (sessionData.authenticated && sessionData.user) {
          setUser(sessionData.user);
          if (sessionData.token) {
            setToken(sessionData.token);
          }
          setNeedsInitialSetup(false);
        } else {
          setUser(null);
          setToken(null);
        }
      }
    } catch (err) {
      console.error("Failed checking auth status / SSO session:", err);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  const setAuthenticatedSession = useCallback((newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
    setNeedsInitialSetup(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setToken(null);
      setUser(null);
    }
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      if (!token && !user) {
        throw new Error("Not authenticated");
      }
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      headers.set("X-Requested-With", "XMLHttpRequest");
      if (typeof init.body === "string" && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      const res = await fetch(input, { ...init, credentials: "include", headers });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
      }
      return res;
    },
    [token, user]
  );

  const hasPermission = useCallback(
    (module: PermissionModule, action: PermissionAction = "view") => {
      if (!user) return false;
      if (user.roleSlug === "super_admin") return true;
      return (
        user.permissions.includes(`${module}:${action}`) ||
        user.permissions.includes(module)
      );
    },
    [user]
  );

  const hasAnyModulePermission = useCallback(
    (module: PermissionModule) => {
      if (!user) return false;
      if (user.roleSlug === "super_admin") return true;
      return ALL_ACTIONS.some((act) => hasPermission(module, act));
    },
    [user, hasPermission]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        needsInitialSetup,
        smtpConfigured,
        loadingStatus,
        refreshAuthStatus,
        setAuthenticatedSession,
        logout,
        authFetch,
        hasPermission,
        hasAnyModulePermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
