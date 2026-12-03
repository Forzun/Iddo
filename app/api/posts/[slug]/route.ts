import { NextResponse } from "next/server"

import { getRequestSession } from "@/lib/auth-server"
import { deletePost, getPost } from "@/lib/posts"

export const runtime = "nodejs"

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getRequestSession(request)

  if (!session) {
    return NextResponse.json(
      { error: "You must be signed in to delete an entry." },
      { status: 401 }
    )
  }

  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 })
  }

  if (post.meta.authorId !== session.user.id) {
    return NextResponse.json(
      { error: "You can only delete your own entries." },
      { status: 403 }
    )
  }

  await deletePost(slug, session.user.id)

  return NextResponse.json({ ok: true })
}
