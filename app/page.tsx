import { FileText, LockKeyhole } from "lucide-react"

import { AuthButton } from "@/components/auth-button"
import { PostFeed } from "@/components/post-feed"
import { SiteHeader } from "@/components/site-header"
import { getServerSession } from "@/lib/auth-server"
import { getPostsByAuthor } from "@/lib/posts"
import { siteConfig } from "@/lib/site"

export const dynamic = "force-dynamic"

export const metadata = {
  description: siteConfig.description,
}

export default async function Page() {
  const session = await getServerSession()
  const posts = session
    ? await getPostsByAuthor(session.user.id, { viewerId: session.user.id })
    : []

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
                {session
                  ? "Your notebook for thoughts, projects, and ideas. Share your profile when you are ready for others to read."
                  : "A quieter place to keep thoughts, projects, and ideas. Sign in to start your own notebook."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground opacity-40" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-foreground" />
                </span>
                {session ? "Your notebook" : "Private by default"}
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                <FileText className="size-3.5" />
                {session
                  ? `${posts.length} ${posts.length === 1 ? "entry" : "entries"}`
                  : "Sign in to begin"}
              </span>
            </div>
          </div>
        </section>

        {session ? (
          <PostFeed posts={posts.map((post) => post.meta)} />
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-border/70 px-6 py-16 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-2xl border border-border bg-muted text-muted-foreground">
              <LockKeyhole className="size-5" />
            </span>
            <p className="mt-4 text-sm font-medium">Your notebook starts here.</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Sign in with Google to get your own space and a guide to start
              writing.
            </p>
            <div className="mt-5 flex justify-center">
              <AuthButton callbackURL="/" />
            </div>
          </div>
        )}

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
