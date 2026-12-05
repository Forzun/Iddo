import {
  handleUpload,
  type HandleUploadBody,
} from "@vercel/blob/client"
import { NextResponse } from "next/server"

import { getRequestSession } from "@/lib/auth-server"
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  UPLOAD_NAME_PATTERN,
} from "@/lib/images"

export const runtime = "nodejs"

export async function POST(request: Request) {
  let body: HandleUploadBody

  try {
    body = (await request.json()) as HandleUploadBody
  } catch {
    return NextResponse.json(
      { error: "Invalid upload request." },
      { status: 400 }
    )
  }

  try {
    const response = await handleUpload({
      body,
      request,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => {
        const session = await getRequestSession(request)

        if (!session) {
          throw new Error("You must be signed in to upload images.")
        }

        const filename = pathname.startsWith("uploads/")
          ? pathname.slice("uploads/".length)
          : ""

        if (!UPLOAD_NAME_PATTERN.test(filename)) {
          throw new Error("Invalid upload path.")
        }

        return {
          allowedContentTypes: Object.keys(IMAGE_TYPES),
          maximumSizeInBytes: MAX_IMAGE_BYTES,
          addRandomSuffix: false,
          tokenPayload: session.user.id,
        }
      },
    })

    return NextResponse.json(response)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not start the upload."
    const status = message.includes("signed in") ? 401 : 400

    return NextResponse.json({ error: message }, { status })
  }
}
