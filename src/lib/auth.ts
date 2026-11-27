import { getSupabaseClient } from "@/lib/supabase/client";

export function getSafeRedirectPath(
  redirect: string | null,
  fallback = "/account"
) {
  if (
    !redirect ||
    !redirect.startsWith("/") ||
    redirect.startsWith("//") ||
    redirect.includes("\\") ||
    /[\u0000-\u001f]/.test(redirect)
  ) {
    return fallback;
  }
  return redirect;
}

export function subscribeToLocationSearch(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

export function getLocationSearch() {
  return window.location.search;
}

export function getServerLocationSearch() {
  return "";
}

export async function loginUser(email: string, password: string) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function validateToken() {
  const { data, error } = await getSupabaseClient().auth.getUser();
  return !error && Boolean(data.user);
}

export async function registerUser(
  username: string,
  email: string,
  password: string,
  emailRedirectTo?: string
) {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email,
    password,
    options: {
      data: { username, full_name: username },
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchCurrentUser() {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error || !data.user) return null;

  return {
    ...data.user,
    name:
      data.user.user_metadata.full_name ||
      data.user.user_metadata.username ||
      data.user.email ||
      "",
  };
}

export async function logout() {
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) throw new Error(error.message);
}
