import { SiteHeader } from "@/components/site-header"

export default function ProfileRedirectLoading() {
  return (
    <div role="status" aria-label="Loading profile" className="min-h-svh">
      <SiteHeader />
      <main className="mx-auto flex min-h-[60svh] w-full max-w-3xl items-center justify-center px-5">
        <div className="flex flex-col items-center gap-3">
          <div className="size-10 animate-pulse rounded-2xl bg-muted" />
          <div className="h-3 w-28 animate-pulse rounded bg-muted" />
        </div>
      </main>
      <span className="sr-only">Loading profile</span>
    </div>
  )
}
