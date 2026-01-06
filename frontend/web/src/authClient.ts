import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";
import { jwtDecode } from "jwt-decode";

type Role = "admin" | "lender";

type JwtPayload = {
  role: Role;
  exp: number;
  sub: string;
  email: string;
};

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

type AuthUser = {
  role: Role;
  userId: string;
  email: string;
  mustChangePassword?: boolean;
};

const API_BASE =
  (import.meta as { env?: Record<string, string> })?.env?.VITE_API_BASE ??
  (typeof window !== "undefined" ? `${window.location.origin.replace(/:\d+$/, ":3000")}/api` : "http://localhost:3000/api");
export const REFRESH_STORAGE_KEY = "prestamistas_refresh_token";

type TokenActions = {
  getTokens: () => { accessToken: string | null; refreshToken: string | null };
  setTokens: (tokens: AuthTokens) => void;
  clearTokens: () => void;
};

const loadStoredRefreshToken = (): string | null => {
  try {
    return sessionStorage.getItem(REFRESH_STORAGE_KEY);
  } catch (e) {
    console.error("No se pudo leer refresh token", e);
    return null;
  }
};

const persistRefreshToken = (token: string | null) => {
  try {
    if (token) sessionStorage.setItem(REFRESH_STORAGE_KEY, token);
    else sessionStorage.removeItem(REFRESH_STORAGE_KEY);
  } catch (e) {
    console.error("No se pudo persistir refresh token", e);
  }
};
let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = loadStoredRefreshToken();

let tokenActions: TokenActions = {
  getTokens: () => ({ accessToken: inMemoryAccessToken, refreshToken: inMemoryRefreshToken }),
  setTokens: (tokens) => {
    inMemoryAccessToken = tokens.accessToken;
    inMemoryRefreshToken = tokens.refreshToken;
    persistRefreshToken(tokens.refreshToken);
  },
  clearTokens: () => {
    inMemoryAccessToken = null;
    inMemoryRefreshToken = null;
    persistRefreshToken(null);
  },
};

export const bindTokenActions = (actions: TokenActions) => {
  tokenActions = actions;
};

const decodeUser = (token: string): AuthUser => {
  const decoded = jwtDecode<JwtPayload>(token);
  return { role: decoded.role, userId: decoded.sub, email: decoded.email };
};

const client: AxiosInstance = axios.create({ baseURL: API_BASE, timeout: 10000 });
client.interceptors.request.use((config) => {
  const { accessToken } = tokenActions.getTokens();
  if (accessToken) {
    config.headers = { ...(config.headers || {}), Authorization: `Bearer ${accessToken}` };
  }
  return config;
});

let refreshing = false;
let waitQueue: Array<(token: string | null) => void> = [];

const enqueueWait = () => new Promise<string | null>((resolve) => waitQueue.push(resolve));
const flushQueue = (token: string | null) => {
  waitQueue.forEach((resolve) => resolve(token));
  waitQueue = [];
};

const performRefresh = async (): Promise<{ tokens: AuthTokens; user: AuthUser }> => {
  const { refreshToken } = tokenActions.getTokens();
  if (!refreshToken) throw new Error("No refresh token available");
  const { data } = await axios.post<AuthTokens & { role: Role }>(`${API_BASE}/auth/refresh`, { refreshToken });
  const tokens: AuthTokens = { accessToken: data.accessToken, refreshToken: data.refreshToken };
  tokenActions.setTokens(tokens);
  return { tokens, user: decodeUser(tokens.accessToken) };
};

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (!original) throw error;
    if (error.response?.status === 403) {
      tokenActions.clearTokens();
      throw error;
    }
    if (error.response?.status !== 401 || original._retry) {
      throw error;
    }
    if (!tokenActions.getTokens().refreshToken) {
      tokenActions.clearTokens();
      throw error;
    }
    if (refreshing) {
      const token = await enqueueWait();
      if (!token) {
        throw error;
      }
      original._retry = true;
      original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` };
      return client(original);
    }
    refreshing = true;
    try {
      const { tokens } = await performRefresh();
      flushQueue(tokens.accessToken);
      original._retry = true;
      original.headers = { ...(original.headers || {}), Authorization: `Bearer ${tokens.accessToken}` };
      return client(original);
    } catch (err) {
      flushQueue(null);
      tokenActions.clearTokens();
      throw err;
    } finally {
      refreshing = false;
    }
  },
);

export const authApi = {
  login: async (
    email: string,
    password: string,
  ): Promise<{ user: AuthUser; tokens: AuthTokens }> => {
    const { data } = await client.post<AuthTokens & { role: Role; mustChangePassword: boolean }>("/auth/login", {
      email,
      password,
    });
    const tokens: AuthTokens = { accessToken: data.accessToken, refreshToken: data.refreshToken };
    tokenActions.setTokens(tokens);
    const user = decodeUser(tokens.accessToken);
    return { user: { ...user, mustChangePassword: data.mustChangePassword }, tokens };
  },
  refresh: async (): Promise<{ user: AuthUser; tokens: AuthTokens }> => {
    const { user, tokens } = await performRefresh();
    return { user, tokens };
  },
  logout: async () => {
    try {
      const { refreshToken } = tokenActions.getTokens();
      if (refreshToken) await client.post("/auth/logout", { refreshToken });
    } finally {
      tokenActions.clearTokens();
    }
  },
  activate: async (token: string, password: string) => {
    await client.post("/auth/activate-account", { token, password });
  },
  getClient: () => client,
  hasStoredRefreshToken: () => Boolean(tokenActions.getTokens().refreshToken || loadStoredRefreshToken()),
};

export type { AuthUser, Role, AuthTokens };
