import { FileText } from "lucide-react"

import { PostFeed } from "@/components/post-feed"
import { SiteHeader } from "@/components/site-header"
import { getServerSession } from "@/lib/auth-server"
import { getAllPosts } from "@/lib/posts"
import { siteConfig } from "@/lib/site"

export const dynamic = "force-dynamic"

export const metadata = {
  description: siteConfig.description,
}

export default async function Page() {
  const session = await getServerSession()
  const posts = await getAllPosts({ viewerId: session?.user.id })

  return (
    <div className="min-h-svh overflow-x-clip">
      <SiteHeader />

      <main className="relative mx-auto w-full max-w-3xl px-5 pb-24">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-28 left-1/2 -z-10 h-72 w-[52rem] -translate-x-1/2 rounded-full bg-foreground/[0.04] blur-[120px]"
        />

        <section className="pt-14">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-[42px] leading-none font-semibold tracking-[-0.04em]">
                {siteConfig.name}
                <span className="text-muted-foreground">.</span>
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                Blogs, system design breakdowns & new ideas — written in the open
                and kept as MDX files.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground opacity-40" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-foreground" />
                </span>
                Open notebook
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                <FileText className="size-3.5" />
                {posts.length} {posts.length === 1 ? "entry" : "entries"}
              </span>
            </div>
          </div>
        </section>

        <PostFeed posts={posts.map((post) => post.meta)} />

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          <p>
            Built with Next.js, MDX &{" "}
            <span className="text-foreground">a lot of coffee</span>.
          </p>
          <p>
            <kbd className="rounded border border-border/70 bg-muted/50 px-1 py-0.5 font-mono text-[10px]">
              d
            </kbd>{" "}
            toggles the theme
          </p>
        </footer>
      </main>
    </div>
  )
}
