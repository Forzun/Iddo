import { NextResponse } from "next/server"

import { countImages, MAX_IMAGES } from "@/lib/images"
import { isPostFont } from "@/lib/fonts"
import { getRequestSession } from "@/lib/auth-server"
import { getPost, postExists, savePost, slugify } from "@/lib/posts"

export const runtime = "nodejs"

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

export async function POST(request: Request) {
  const session = await getRequestSession(request)

  if (!session) {
    return NextResponse.json(
      { error: "You must be signed in to save an entry." },
      { status: 401 }
    )
  }

  let body: Record<string, unknown>

  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }

  const title = typeof body.title === "string" ? body.title : ""
  const content = typeof body.content === "string" ? body.content : ""
  const previousSlug =
    typeof body.previousSlug === "string" && body.previousSlug.length > 0
      ? body.previousSlug
      : undefined
  const slug = slugify(
    typeof body.slug === "string" && body.slug.length > 0 ? body.slug : title
  )

  if (!title.trim()) {
    return NextResponse.json({ error: "A title is required." }, { status: 400 })
  }

  if (!slug) {
    return NextResponse.json(
      { error: "Could not generate a slug from that title." },
      { status: 400 }
    )
  }

  if (countImages(content) > MAX_IMAGES) {
    return NextResponse.json(
      { error: `Entries can include up to ${MAX_IMAGES} images.` },
      { status: 400 }
    )
  }

  if (previousSlug) {
    const existing = await getPost(previousSlug)

    if (!existing) {
      return NextResponse.json(
        { error: "That entry no longer exists." },
        { status: 404 }
      )
    }

    if (existing.meta.authorId !== session.user.id) {
      return NextResponse.json(
        { error: "You can only edit your own entries." },
        { status: 403 }
      )
    }
  }

  const editingSameSlug = previousSlug === slug

  if (!editingSameSlug && (await postExists(slug))) {
    return NextResponse.json(
      { error: `An entry with the slug "${slug}" already exists.` },
      { status: 409 }
    )
  }

  try {
    const meta = await savePost({
      slug,
      title,
      description: typeof body.description === "string" ? body.description : "",
      category: typeof body.category === "string" ? body.category : "Writing",
      date: typeof body.date === "string" ? body.date : "",
      draft: body.draft === true,
      locked: body.locked === true,
      font: isPostFont(body.font) ? body.font : undefined,
      cover: typeof body.cover === "string" ? body.cover : "",
      tags: toStringArray(body.tags),
      content,
      authorId: session.user.id,
      previousSlug,
    })

    return NextResponse.json({ ok: true, post: meta })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not save the entry."
    const status = message.includes("already exists")
      ? 409
      : message.includes("own entries")
        ? 403
        : 500

    return NextResponse.json({ error: message }, { status })
  }
}
