import { SiteHeader } from "@/components/site-header"

export default function ProfileLoading() {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      className="min-h-svh overflow-x-clip"
    >
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <section className="pt-12">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <div className="size-16 shrink-0 animate-pulse rounded-2xl bg-muted" />
              <div className="space-y-2.5 pt-1">
                <div className="h-7 w-40 animate-pulse rounded-lg bg-muted" />
                <div className="h-4 w-24 animate-pulse rounded bg-muted/70" />
                <div className="h-3 w-28 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
            <div className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          </div>

          <div className="mt-6 h-4 w-24 animate-pulse rounded bg-muted/70" />
        </section>

        <div className="mt-10 space-y-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-border/60 bg-card/30 p-5"
            >
              <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
              <div className="mt-3 h-4 w-full animate-pulse rounded bg-muted/70" />
              <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-muted/70" />
              <div className="mt-4 flex gap-2">
                <div className="h-5 w-16 animate-pulse rounded bg-muted/70" />
                <div className="h-5 w-20 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
          ))}
        </div>
      </main>

      <span className="sr-only">Loading profile</span>
    </div>
  )
}
