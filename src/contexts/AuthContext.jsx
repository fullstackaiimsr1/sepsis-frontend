import React, { createContext, useContext, useEffect, useState } from "react";
import { api, formatApiError, setToken, getToken } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = checking, false = unauth, object = auth
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    const t = getToken();
    if (!t) {
      setUser(false);
      return;
    }
    api
      .get("/auth/me")
      .then((r) => mounted && setUser(r.data))
      .catch(() => {
        setToken(null);
        if (mounted) setUser(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function login(email, password) {
    setError("");
    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (data.access_token) setToken(data.access_token);
      setUser(data);
      return true;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      // ignore
    }
    setToken(null);
    setUser(false);
  }

  async function register(name, email, password, role) {
    setError("");
    try {
      await api.post("/auth/register", { name, email, password, role });
      return true;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }

  async function forgotPasswordRequest(email) {
    setError("");
    try {
      const { data } = await api.post("/auth/forgot/request", { email });
      return data;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return null;
    }
  }

  async function forgotPasswordReset(email, pin, newPassword) {
    setError("");
    try {
      await api.post("/auth/forgot/reset", { email, pin, new_password: newPassword });
      return true;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        register,
        forgotPasswordRequest,
        forgotPasswordReset,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
