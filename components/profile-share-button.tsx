"use client"

import * as React from "react"
import { Check, Share2 } from "lucide-react"

import { Button } from "@/components/interior/button"

export function ProfileShareButton({ path }: { path: string }) {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current)
      }
    }
  }, [])

  async function share() {
    const url = new URL(path, window.location.origin).toString()

    if (navigator.share) {
      try {
        await navigator.share({ title: "Iddo profile", url })
        return
      } catch (error) {
        if ((error as DOMException).name === "AbortError") {
          return
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)

      if (timer.current) {
        clearTimeout(timer.current)
      }

      timer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5 rounded-full"
      onClick={share}
    >
      {copied ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
      {copied ? "Link copied" : "Share profile"}
    </Button>
  )
}
