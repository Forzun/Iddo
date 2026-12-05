export default function WriteLoading() {
  return (
    <div role="status" aria-label="Loading editor" className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="size-7 animate-pulse rounded-md bg-muted" />
            <span className="hidden h-4 w-px bg-border sm:block" />
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 w-16 animate-pulse rounded-lg bg-muted" />
            <div className="size-8 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-10 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-border/60 p-5">
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-64 animate-pulse rounded-lg bg-muted/60" />
          </div>
          <div className="space-y-3 rounded-xl border border-border/60 p-5">
            <div className="h-8 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-64 animate-pulse rounded-lg bg-muted/60" />
          </div>
        </div>
        <div className="mt-6 h-9 w-40 animate-pulse rounded-lg bg-muted" />
      </div>
      <span className="sr-only">Loading editor</span>
    </div>
  )
}
