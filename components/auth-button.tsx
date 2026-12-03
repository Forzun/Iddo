"use client"

import * as React from "react"
import Image from "next/image"
import { Link } from "next-view-transitions"
import { useRouter } from "next/navigation"
import { Loader2, LogIn, LogOut } from "lucide-react"

import { Button } from "@/components/interior/button"
import { authClient } from "@/lib/auth-client"

export function AuthButton({
  callbackURL = "/",
}: {
  callbackURL?: string
} = {}) {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [busy, setBusy] = React.useState(false)

  if (isPending) {
    return (
      <span
        aria-hidden
        className="size-8 animate-pulse rounded-full bg-muted"
      />
    )
  }

  if (!session) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 rounded-full px-3 text-muted-foreground hover:text-foreground"
        disabled={busy}
        onClick={async () => {
          setBusy(true)

          try {
            await authClient.signIn.social({
              provider: "google",
              callbackURL,
            })
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <LogIn className="size-3.5" />
        )}
        <span className="hidden sm:inline">Sign in</span>
      </Button>
    )
  }

  const label = session.user.name || session.user.email || "Account"
  const initial = label.charAt(0).toUpperCase()

  return (
    <div className="flex items-center gap-1.5">
      <Link
        href="/profile"
        title="Your profile"
        className="flex min-w-0 items-center gap-1.5 rounded-full transition-opacity hover:opacity-80"
      >
        <span className="relative grid size-7 place-items-center overflow-hidden rounded-full border border-border bg-muted text-[11px] font-semibold text-muted-foreground">
          {session.user.image ? (
            <Image
              src={session.user.image}
              alt=""
              fill
              sizes="28px"
              className="object-cover"
            />
          ) : (
            initial
          )}
        </span>
        <span className="hidden max-w-24 truncate text-xs font-medium text-muted-foreground sm:inline">
          {session.user.name}
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Sign out"
        title="Sign out"
        disabled={busy}
        className="text-muted-foreground hover:text-foreground"
        onClick={async () => {
          setBusy(true)

          try {
            await authClient.signOut()
            router.push("/")
            router.refresh()
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <LogOut className="size-4" />
        )}
      </Button>
    </div>
  )
}
