import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, PenLine } from "lucide-react"

import { AuthButton } from "@/components/auth-button"
import {
  MdxEditor,
  type EditorInitialPost,
} from "@/components/editor/mdx-editor"
import { SiteHeader } from "@/components/site-header"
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
  const [session, post] = await Promise.all([
    getServerSession(),
    slug ? getPost(slug) : Promise.resolve(null),
  ])
  const signInCallback = slug ? `/write?slug=${encodeURIComponent(slug)}` : "/write"

  if (!session) {
    return (
      <div className="min-h-svh">
        <SiteHeader />
        <main className="mx-auto flex min-h-[70svh] w-full max-w-3xl flex-col items-center justify-center px-5 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-border bg-muted text-muted-foreground">
            <PenLine className="size-5" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            Sign in to write
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Your entries are tied to your Google account. Sign in to start a new
            entry or edit your existing ones.
          </p>
          <div className="mt-6">
            <AuthButton callbackURL={signInCallback} />
          </div>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to entries
          </Link>
        </main>
      </div>
    )
  }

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
        locked: post.meta.locked,
        font: post.meta.font,
        cover: post.meta.cover,
        content: post.content,
      }
    : null

  return <MdxEditor initial={initial} />
}
