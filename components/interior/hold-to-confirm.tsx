"use client"

import * as React from "react"
import { Check, Hand, Loader2 } from "lucide-react"

import { buttonVariants, type ButtonVariant } from "@/components/interior/button"
import { cn } from "@/lib/utils"

type Status = "idle" | "holding" | "working" | "confirmed"
type HoldVariant = Extract<
  ButtonVariant,
  "default" | "outline" | "ghost" | "destructive"
>

const fillStyles: Record<HoldVariant, string> = {
  default: "bg-primary-foreground/25",
  outline: "bg-foreground/10",
  ghost: "bg-foreground/10",
  destructive: "bg-destructive/25",
}

export type HoldToConfirmProps = Omit<
  React.ComponentProps<"button">,
  "onClick" | "children"
> & {
  onConfirm: () => void | Promise<void>
  duration?: number
  resetDelay?: number
  label?: React.ReactNode
  holdingLabel?: React.ReactNode
  workingLabel?: React.ReactNode
  confirmedLabel?: React.ReactNode
  icon?: React.ReactNode
  variant?: HoldVariant
}

export function HoldToConfirm({
  onConfirm,
  duration = 1000,
  resetDelay = 1600,
  label = "Hold to confirm",
  holdingLabel = "Keep holding…",
  workingLabel = "Working…",
  confirmedLabel = "Done",
  icon,
  variant = "outline",
  disabled = false,
  className,
  ...props
}: HoldToConfirmProps) {
  const [status, setStatus] = React.useState<Status>("idle")
  const [progress, setProgress] = React.useState(0)

  const startedAt = React.useRef(0)
  const completed = React.useRef(false)
  const onConfirmRef = React.useRef(onConfirm)

  React.useEffect(() => {
    onConfirmRef.current = onConfirm
  }, [onConfirm])

  React.useEffect(() => {
    if (status !== "holding") return

    completed.current = false
    startedAt.current = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - startedAt.current) / duration)

      setProgress(ratio)

      if (ratio >= 1) {
        completed.current = true
        setStatus("working")
        return
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    const cancel = () => {
      if (completed.current) return

      cancelAnimationFrame(frame)
      setProgress(0)
      setStatus("idle")
    }

    window.addEventListener("pointerup", cancel)
    window.addEventListener("pointercancel", cancel)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointerup", cancel)
      window.removeEventListener("pointercancel", cancel)
    }
  }, [status, duration])

  React.useEffect(() => {
    if (status !== "working") return

    let cancelled = false

    Promise.resolve(onConfirmRef.current())
      .then(() => {
        if (cancelled) return
        setProgress(1)
        setStatus("confirmed")
      })
      .catch(() => {
        if (cancelled) return
        setProgress(0)
        setStatus("idle")
      })

    return () => {
      cancelled = true
    }
  }, [status])

  React.useEffect(() => {
    if (status !== "confirmed") return

    const timer = window.setTimeout(() => {
      setProgress(0)
      setStatus("idle")
    }, resetDelay)

    return () => window.clearTimeout(timer)
  }, [status, resetDelay])

  const canStart = !disabled && status === "idle"

  function start() {
    if (!canStart) return

    setProgress(0)
    setStatus("holding")
  }

  function cancelHold() {
    if (status !== "holding") return

    setProgress(0)
    setStatus("idle")
  }

  const stateLabel = {
    idle: label,
    holding: holdingLabel,
    working: workingLabel,
    confirmed: confirmedLabel,
  }[status]

  const stateIcon =
    status === "working" ? (
      <Loader2 className="size-4 animate-spin" />
    ) : status === "confirmed" ? (
      <Check className="size-4" />
    ) : (
      (icon ?? <Hand className="size-4" />)
    )

  return (
    <button
      {...props}
      type="button"
      data-state={status}
      disabled={disabled || status === "working"}
      className={cn(
        buttonVariants({ variant }),
        "relative touch-none overflow-hidden",
        className
      )}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        start()
      }}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(event) => {
        if (event.key !== " " && event.key !== "Enter") return
        if (event.repeat) return

        event.preventDefault()
        start()
      }}
      onKeyUp={(event) => {
        if (event.key !== " " && event.key !== "Enter") return

        cancelHold()
      }}
      onBlur={cancelHold}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 transition-[width] duration-75 ease-linear",
          fillStyles[variant]
        )}
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <span
        aria-live="polite"
        className="relative z-10 inline-flex items-center gap-2"
      >
        {stateIcon}
        {stateLabel}
      </span>
    </button>
  )
}
