import { getSupabaseClient } from "@/lib/supabase/client";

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
  password: string
) {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email,
    password,
    options: { data: { username, full_name: username } },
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
