import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function getRequestUser(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;

  const token = authorization.slice("Bearer ".length);
  const { data, error } = await createSupabaseAdminClient().auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

export async function requireRequestUser(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }),
    };
  }
  return { user, response: null };
}

export async function requireStoreAdministrator(request: Request) {
  const { user, response } = await requireRequestUser(request);
  if (response) return { user: null, response };

  if (user.app_metadata.role !== "admin") {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Administrator access is required." },
        { status: 403 }
      ),
    };
  }

  return { user, response: null };
}
