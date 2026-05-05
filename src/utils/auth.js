export const AUTH_TOKEN_KEY = "shikderFoundationAuthToken";
export const AUTH_COOKIE_NAME = "shikderFoundationAuthToken";

const isSecureContext = () =>
  typeof window !== "undefined" && window.location.protocol === "https:";

export const getAuthToken = () => localStorage.getItem(AUTH_TOKEN_KEY);

export const setAuthToken = (token) => {
  localStorage.setItem(AUTH_TOKEN_KEY, token);

  const secure = isSecureContext() ? "; Secure" : "";
  document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}${secure}`;
};

export const clearAuthToken = () => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  document.cookie = `${AUTH_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0`;
};

export const getAuthHeaders = () => {
  const token = getAuthToken();

  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  };
};

export const getTokenFromLoginResponse = (responseData) => {
  return (
    responseData?.token ||
    responseData?.access_token ||
    responseData?.jwt ||
    responseData?.data?.token ||
    responseData?.data?.access_token ||
    responseData?.user?.token ||
    null
  );
};
