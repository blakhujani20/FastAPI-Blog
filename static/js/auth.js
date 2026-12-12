import { clearComposerSession } from "/static/js/composer_session.js";

let currentUser = null;
let currentUserToken = null;
let userRequest = null;

export async function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  if (currentUser && currentUserToken === token) {
    return currentUser;
  }

  // Return in-progress fetch to prevent duplicate API calls
  if (userRequest?.token === token) {
    return userRequest.promise;
  }

  const request = { token };
  userRequest = request;
  request.promise = (async () => {
    try {
      const response = await fetch("/api/users/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const user = await response.json();
        if (getToken() !== token) return null;
        currentUser = user;
        currentUserToken = token;
        return currentUser;
      }

      if (getToken() === token) {
        localStorage.removeItem("access_token");
      }
      return null;
    } catch (error) {
      console.error("Error fetching current user:", error);
      return null;
    } finally {
      if (userRequest === request) userRequest = null;
    }
  })();

  return request.promise;
}

export function logout() {
  localStorage.removeItem("access_token");
  clearComposerSession();
  clearUserCache();
  window.location.href = "/";
}

export function getToken() {
  return localStorage.getItem("access_token");
}

export function setToken(token) {
  localStorage.setItem("access_token", token);
}

export function clearUserCache() {
  currentUser = null;
  currentUserToken = null;
}

export async function authFetch(url, { expectedToken, ...options } = {}) {
  const parsedUrl = new URL(url, window.location.origin);
  if (
    parsedUrl.origin !== window.location.origin ||
    !(parsedUrl.pathname === "/api" || parsedUrl.pathname.startsWith("/api/"))
  ) {
    throw new Error("authFetch only supports same-origin /api requests");
  }

  const token = getToken();
  if (expectedToken !== undefined && token !== expectedToken) return null;
  if (!token) {
    window.location.href = "/login";
    return null;
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${parsedUrl.pathname}${parsedUrl.search}`, {
    ...options,
    mode: "same-origin",
    redirect: "manual",
    headers,
  });
  if (getToken() !== token) return null;

  if (
    response.type === "opaqueredirect" ||
    response.redirected ||
    (response.status >= 300 && response.status < 400)
  ) {
    throw new Error("Unexpected redirect on authenticated API request");
  }

  if (response.status === 401) {
    localStorage.removeItem("access_token");
    clearUserCache();
    window.location.href = "/login";
    return null;
  }

  return response;
}
