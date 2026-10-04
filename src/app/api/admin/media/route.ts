import { NextResponse } from "next/server";
import {
  getWordPressApiUrl,
  getWordPressServiceHeaders,
  requireStoreAdministrator,
} from "@/lib/admin-api";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request) {
  const denied = await requireStoreAdministrator(request);
  if (denied) return denied;

  const serviceHeaders = getWordPressServiceHeaders();
  if (!serviceHeaders) {
    return NextResponse.json({ error: "WordPress media credentials are not configured." }, { status: 500 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Images must be 12 MB or smaller." }, { status: 413 });
  }

  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

  try {
    const response = await fetch(`${getWordPressApiUrl()}/media`, {
      method: "POST",
      headers: {
        ...serviceHeaders,
        "Content-Type": file.type,
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
      body: Buffer.from(await file.arrayBuffer()),
      cache: "no-store",
    });
    const media = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        { error: media?.message || "WordPress could not upload this image." },
        { status: response.status }
      );
    }

    return NextResponse.json({ id: media.id, url: media.source_url, alt: media.alt_text || "" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to reach the WordPress media library." }, { status: 502 });
  }
}