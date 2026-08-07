const API_URL = "https://simplyvictoria1.com/wp-json";

export async function loginUser(username: string, password: string) {
  const res = await fetch(`${API_URL}/jwt-auth/v1/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Login failed");
  }

  const data = await res.json();
  localStorage.setItem("jwt_token", data.token);
  return data;
}

export async function validateToken() {
  const token = localStorage.getItem("jwt_token");
  if (!token) return false;

  const res = await fetch(`${API_URL}/jwt-auth/v1/token/validate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  return res.ok;
}

export async function fetchCurrentUser() {
  const token = localStorage.getItem("jwt_token");
  if (!token) return null;

  const res = await fetch(`${API_URL}/wp/v2/users/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) return null;
  return res.json();
}

export function getAuthHeaders() {
  const token = localStorage.getItem("jwt_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function logout() {
  localStorage.removeItem("jwt_token");
}