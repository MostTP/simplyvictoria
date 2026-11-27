import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function PUT(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("tagId" in body) ||
    typeof body.tagId !== "number" ||
    !Number.isInteger(body.tagId) ||
    body.tagId <= 0 ||
    !("imageId" in body) ||
    (body.imageId !== null &&
      (typeof body.imageId !== "number" ||
        !Number.isInteger(body.imageId) ||
        body.imageId <= 0))
  ) {
    return NextResponse.json(
      { error: "Provide a valid tag and image." },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("tags")
    .update({ image_media_id: body.imageId })
    .eq("id", body.tagId)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `Unable to save tag image: ${error.message}` },
      { status: 502 }
    );
  }
  if (!data) {
    return NextResponse.json({ error: "Tag not found." }, { status: 404 });
  }

  revalidateTag("products", { expire: 0 });
  return NextResponse.json({ saved: true });
}
