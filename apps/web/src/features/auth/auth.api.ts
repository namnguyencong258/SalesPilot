import { api, clearTokens, getRefreshToken, setTokens } from "../../lib/api";
import type { ApiSuccess, AuthPayload, User } from "../../types/crm";

export async function loginRequest(email: string, password: string) {
  const response = await api.post<ApiSuccess<AuthPayload>>("/auth/login", { email, password });
  const data = response.data.data;
  setTokens(data.accessToken, data.refreshToken);
  return data.user;
}

export async function fetchMe() {
  const response = await api.get<ApiSuccess<User>>("/auth/me");
  return response.data.data;
}

export async function logoutRequest() {
  const refreshToken = getRefreshToken();
  if (refreshToken) {
    await api.post("/auth/logout", { refreshToken });
  }
  clearTokens();
}
