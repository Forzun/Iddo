import { SiteHeader } from "@/components/site-header"

export default function PostLoading() {
  return (
    <div role="status" aria-label="Loading entry" className="min-h-svh">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <div className="flex items-center justify-between pt-8">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-8 w-16 animate-pulse rounded-full bg-muted" />
        </div>

        <div className="mt-8 aspect-[16/9] animate-pulse rounded-2xl border border-border/60 bg-muted/60" />

        <article className="space-y-4 pt-10">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-5 w-20 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-28 animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-24 animate-pulse rounded bg-muted/70" />
          </div>
          <div className="h-10 w-4/5 animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted/70" />
          <div className="h-px w-full bg-border/60" />
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted/70" />
          </div>
        </article>
      </main>

      <span className="sr-only">Loading entry</span>
    </div>
  )
}
