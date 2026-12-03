import { randomUUID } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import { NextResponse } from "next/server"

import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  isAllowedImageType,
  type ImageType,
} from "@/lib/images"
import { getRequestSession } from "@/lib/auth-server"

export const runtime = "nodejs"

const UPLOADS_DIR = path.join(process.cwd(), "content", "uploads")

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.subarray(start, start + length))
}

function matchesSignature(bytes: Uint8Array, type: ImageType) {
  switch (type) {
    case "image/png":
      return (
        bytes.length >= 4 && bytes[0] === 0x89 && ascii(bytes, 1, 3) === "PNG"
      )
    case "image/jpeg":
    case "image/jpg":
      return (
        bytes.length >= 3 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
      )
    case "image/gif":
      return bytes.length >= 4 && ascii(bytes, 0, 4) === "GIF8"
    case "image/webp":
      return (
        bytes.length >= 12 &&
        ascii(bytes, 0, 4) === "RIFF" &&
        ascii(bytes, 8, 4) === "WEBP"
      )
    case "image/avif":
      return (
        bytes.length >= 12 &&
        ascii(bytes, 4, 4) === "ftyp" &&
        ["avif", "avis"].includes(ascii(bytes, 8, 4))
      )
    default:
      return false
  }
}

export async function POST(request: Request) {
  const session = await getRequestSession(request)

  if (!session) {
    return NextResponse.json(
      { error: "You must be signed in to upload images." },
      { status: 401 }
    )
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0")

  if (declaredLength > MAX_IMAGE_BYTES + 1024 * 1024) {
    return NextResponse.json(
      { error: "That image is too large." },
      { status: 413 }
    )
  }

  let form: FormData

  try {
    form = await request.formData()
  } catch {
    return NextResponse.json(
      { error: "Could not read the upload." },
      { status: 400 }
    )
  }

  const file = form.get("file")

  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "Choose an image to upload." },
      { status: 400 }
    )
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "That image is empty." }, { status: 400 })
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      {
        error: `Images must be ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB or smaller.`,
      },
      { status: 413 }
    )
  }

  if (!isAllowedImageType(file.type)) {
    return NextResponse.json(
      {
        error: "Only PNG, JPEG, WebP, GIF, and AVIF images can be uploaded.",
      },
      { status: 415 }
    )
  }

  const bytes = new Uint8Array(await file.arrayBuffer())

  if (!matchesSignature(bytes, file.type)) {
    return NextResponse.json(
      { error: "That file does not look like a valid image." },
      { status: 415 }
    )
  }

  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true })

    const name = `${randomUUID()}.${IMAGE_TYPES[file.type]}`
    await fs.writeFile(path.join(UPLOADS_DIR, name), bytes)

    return NextResponse.json({ url: `/api/uploads/${name}` })
  } catch {
    return NextResponse.json(
      { error: "Could not save the image." },
      { status: 500 }
    )
  }
}
