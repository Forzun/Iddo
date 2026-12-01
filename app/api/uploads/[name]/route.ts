import fs from "node:fs/promises"
import path from "node:path"
import { NextResponse } from "next/server"

import { contentTypeForUpload, UPLOAD_NAME_PATTERN } from "@/lib/images"

export const runtime = "nodejs"

const UPLOADS_DIR = path.join(process.cwd(), "content", "uploads")

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params

  if (!UPLOAD_NAME_PATTERN.test(name)) {
    return new NextResponse("Not found", { status: 404 })
  }

  const contentType = contentTypeForUpload(name)

  if (!contentType) {
    return new NextResponse("Not found", { status: 404 })
  }

  try {
    const file = await fs.readFile(path.join(UPLOADS_DIR, name))

    return new NextResponse(file, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })
  } catch {
    return new NextResponse("Not found", { status: 404 })
  }
}
