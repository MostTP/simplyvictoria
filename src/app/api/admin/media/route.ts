import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(request: Request) {
  const { user, response: denied } = await requireStoreAdministrator(request);
  if (denied) return denied;
  if (!user) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || !allowedTypes.has(file.type)) {
    return NextResponse.json({ error: "Choose a JPEG, PNG, WebP, or GIF image." }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Images must be 12 MB or smaller." }, { status: 413 });
  }

  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${crypto.randomUUID()}-${fileName}`;
  const supabase = createSupabaseAdminClient();

  try {
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(storagePath, file, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) throw uploadError;

    const { data: media, error: insertError } = await supabase
      .from("media_library")
      .insert({ storage_path: storagePath, alt_text: file.name })
      .select("id, storage_path, alt_text")
      .single();
    if (insertError) {
      await supabase.storage.from("product-images").remove([storagePath]);
      throw insertError;
    }

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(media.storage_path);

    return NextResponse.json(
      { id: media.id, url: data.publicUrl, src: data.publicUrl, alt: media.alt_text },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to upload this image." },
      { status: 502 }
    );
  }
}