import { NextResponse } from "next/server"

import { deletePost } from "@/lib/posts"

export const runtime = "nodejs"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  await deletePost(slug)

  return NextResponse.json({ ok: true })
}
