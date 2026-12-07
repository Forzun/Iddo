import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FileText, PenLine } from "lucide-react"

import { PostFeed } from "@/components/post-feed"
import { ProfileShareButton } from "@/components/profile-share-button"
import { SiteHeader } from "@/components/site-header"
import { buttonVariants } from "@/components/interior/button"
import { getServerSession } from "@/lib/auth-server"
import { getPostsByAuthor } from "@/lib/posts"
import { getProfileByHandle } from "@/lib/profiles"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

function formatJoined(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>
}) {
  const { handle } = await params
  const profile = await getProfileByHandle(handle)

  if (!profile) {
    return { title: "Profile not found" }
  }

  return {
    title: `${profile.name} — Iddo`,
    description: `Read ${profile.name}'s entries on Iddo.`,
  }
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>
}) {
  const { handle } = await params
  const [profile, session] = await Promise.all([
    getProfileByHandle(handle),
    getServerSession(),
  ])

  if (!profile) {
    notFound()
  }

  const isOwner = session?.user.id === profile.id
  const posts = await getPostsByAuthor(profile.id, {
    viewerId: session?.user.id,
  })
  const initial = profile.name.charAt(0).toUpperCase()

  return (
    <div className="min-h-svh overflow-x-clip">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <section className="pt-12">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-muted text-xl font-semibold text-muted-foreground">
                {profile.image ? (
                  <Image
                    src={profile.image}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  initial
                )}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight">
                  {profile.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  @{profile.handle}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Joined {formatJoined(profile.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ProfileShareButton path={`/u/${profile.handle}`} />
              {isOwner ? (
                <Link
                  href="/write"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "gap-1.5 rounded-full px-3.5 font-medium"
                  )}
                >
                  <PenLine className="size-3.5" />
                  New entry
                </Link>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <FileText className="size-3.5" />
            {posts.length} {posts.length === 1 ? "entry" : "entries"}
            {isOwner ? (
              <>
                <span className="text-border">/</span>
                <span>Your profile is public</span>
              </>
            ) : null}
          </div>
        </section>

        <PostFeed posts={posts.map((post) => post.meta)} showAuthor={false} />
      </main>
    </div>
  )
}
