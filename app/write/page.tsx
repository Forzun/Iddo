import { notFound, redirect } from "next/navigation"

import {
  MdxEditor,
  type EditorInitialPost,
} from "@/components/editor/mdx-editor"
import { getServerSession } from "@/lib/auth-server"
import { getPost } from "@/lib/posts"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Write — Iddo",
}

export default async function WritePage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>
}) {
  const { slug } = await searchParams
  const session = await getServerSession()

  if (!session) {
    redirect("/")
  }

  const post = slug ? await getPost(slug) : null

  if (slug && (!post || post.meta.authorId !== session.user.id)) {
    notFound()
  }

  const initial: EditorInitialPost | null = post
    ? {
        slug: post.meta.slug,
        title: post.meta.title,
        description: post.meta.description,
        date: post.meta.date,
        tags: post.meta.tags,
        category: post.meta.category,
        draft: post.meta.draft,
        font: post.meta.font,
        cover: post.meta.cover,
        content: post.content,
      }
    : null

  return <MdxEditor initial={initial} />
}
