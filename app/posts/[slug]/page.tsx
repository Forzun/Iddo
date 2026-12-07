import { ViewTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Clock, LockKeyhole, PenLine } from "lucide-react"

import { Mdx } from "@/components/mdx-remote"
import { PostReader } from "@/components/post-reader"
import { SiteHeader } from "@/components/site-header"
import { buttonVariants } from "@/components/interior/button"
import { getServerSession } from "@/lib/auth-server"
import { getAllPosts, getPost, getPostsByAuthor } from "@/lib/posts"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) {
    return date
  }

  return parsed.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [post, session] = await Promise.all([getPost(slug), getServerSession()])

  if (
    !post ||
    ((post.meta.draft || post.meta.locked) &&
      post.meta.authorId !== session?.user.id)
  ) {
    return { title: "Not found" }
  }

  return {
    title: post.meta.title,
    description: post.meta.description,
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [post, session] = await Promise.all([getPost(slug), getServerSession()])

  if (!post) {
    notFound()
  }

  if (
    (post.meta.draft || post.meta.locked) &&
    post.meta.authorId !== session?.user.id
  ) {
    notFound()
  }

  const isOwner = Boolean(session && post.meta.authorId === session.user.id)
  const posts = post.meta.authorId
    ? await getPostsByAuthor(post.meta.authorId, { viewerId: session?.user.id })
    : await getAllPosts()
  const currentIndex = posts.findIndex((item) => item.meta.slug === slug)
  const newer = currentIndex > 0 ? posts[currentIndex - 1] : null
  const older =
    currentIndex >= 0 && currentIndex < posts.length - 1
      ? posts[currentIndex + 1]
      : null

  return (
    <div className="min-h-svh">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <div className="flex items-center justify-between pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            All entries
          </Link>
          {isOwner ? (
            <Link
              href={`/write?slug=${post.meta.slug}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 rounded-full"
              )}
            >
              <PenLine className="size-3.5" />
              Edit
            </Link>
          ) : null}
        </div>

        {post.meta.cover ? (
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-border/60 bg-muted">
            <Image
              src={post.meta.cover}
              alt={post.meta.title}
              fill
              preload
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        ) : null}

        <article className="pt-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-medium text-foreground/80">
              {post.meta.category}
            </span>
            {post.meta.author?.handle ? (
              <Link
                href={`/u/${post.meta.author.handle}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                {post.meta.author.image ? (
                  <span className="relative size-4 overflow-hidden rounded-full bg-muted">
                    <Image
                      src={post.meta.author.image}
                      alt=""
                      fill
                      sizes="16px"
                      className="object-cover"
                    />
                  </span>
                ) : null}
                {post.meta.author.name}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                {post.meta.author?.image ? (
                  <span className="relative size-4 overflow-hidden rounded-full bg-muted">
                    <Image
                      src={post.meta.author.image}
                      alt=""
                      fill
                      sizes="16px"
                      className="object-cover"
                    />
                  </span>
                ) : null}
                {post.meta.author?.name ?? siteConfig.author}
              </span>
            )}
            <span className="text-border">•</span>
            <span>{formatDate(post.meta.date)}</span>
            <span className="text-border">•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {post.meta.readingTime} min read
            </span>
            {post.meta.draft ? (
              <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                Draft
              </span>
            ) : null}
            {post.meta.locked ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <LockKeyhole className="size-2.5" />
                Locked
              </span>
            ) : null}
          </div>

          <ViewTransition
            name={`post-title-${post.meta.slug}`}
            share="morph"
            default="none"
          >
            <h1 className="mt-4 text-[34px] leading-tight font-semibold tracking-[-0.03em] sm:text-[40px]">
              {post.meta.title}
            </h1>
          </ViewTransition>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            {post.meta.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {post.meta.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-border/60 px-2 py-0.5 text-[11px] text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>

          <hr className="mt-8 border-border/60" />

          <PostReader
            key={post.meta.slug}
            title={post.meta.title}
            font={post.meta.font}
          >
            <Mdx source={post.content} />
          </PostReader>
        </article>

        <nav className="mt-16 grid gap-3 border-t border-border/60 pt-8 sm:grid-cols-2">
          {older ? (
            <Link
              href={`/posts/${older.meta.slug}`}
              className="group rounded-xl border border-border/60 p-4 transition-colors hover:border-foreground/30 hover:bg-card/60"
            >
              <span className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Older
              </span>
              <p className="mt-1 text-sm font-medium transition-colors group-hover:underline group-hover:underline-offset-4">
                {older.meta.title}
              </p>
            </Link>
          ) : (
            <span />
          )}
          {newer ? (
            <Link
              href={`/posts/${newer.meta.slug}`}
              className="group rounded-xl border border-border/60 p-4 text-right transition-colors hover:border-foreground/30 hover:bg-card/60 sm:col-start-2"
            >
              <span className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Newer
              </span>
              <p className="mt-1 text-sm font-medium transition-colors group-hover:underline group-hover:underline-offset-4">
                {newer.meta.title}
              </p>
            </Link>
          ) : null}
        </nav>
      </main>
    </div>
  )
}
