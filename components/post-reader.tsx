"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ALargeSmall, X } from "lucide-react"

import { cn } from "@/lib/utils"

type ReaderSize = "sm" | "md" | "lg" | "xl"
type ReaderFont = "sans" | "serif"

type Heading = {
  id: string
  text: string
  level: number
}

const SIZES: ReaderSize[] = ["sm", "md", "lg", "xl"]
const SCALE: Record<ReaderSize, string> = {
  sm: "0.92",
  md: "1",
  lg: "1.08",
  xl: "1.16",
}
const SIZE_KEY = "iddo:reader-size"
const FONT_KEY = "iddo:reader-font"

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
}

function FontControls({
  size,
  font,
  onSize,
  onFont,
}: {
  size: ReaderSize
  font: ReaderFont
  onSize: (delta: number) => void
  onFont: (next: ReaderFont) => void
}) {
  const scale = Math.round(Number(SCALE[size]) * 100)
  const stepClass =
    "grid h-8 flex-1 place-items-center rounded-lg border border-border/70 text-xs font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
          Text size
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSize(-1)}
            disabled={size === SIZES[0]}
            aria-label="Decrease text size"
            className={stepClass}
          >
            A−
          </button>
          <span className="w-10 text-center text-[11px] text-muted-foreground tabular-nums">
            {scale}%
          </span>
          <button
            type="button"
            onClick={() => onSize(1)}
            disabled={size === SIZES[SIZES.length - 1]}
            aria-label="Increase text size"
            className={stepClass}
          >
            A+
          </button>
        </div>
      </div>

      <div>
        <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
          Typeface
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onFont("sans")}
            aria-pressed={font === "sans"}
            className={cn(
              stepClass,
              font === "sans" && "border-foreground/40 bg-muted text-foreground"
            )}
          >
            Sans
          </button>
          <button
            type="button"
            onClick={() => onFont("serif")}
            aria-pressed={font === "serif"}
            className={cn(
              stepClass,
              "font-serif",
              font === "serif" &&
                "border-foreground/40 bg-muted text-foreground"
            )}
          >
            Serif
          </button>
        </div>
      </div>
    </div>
  )
}

export function PostReader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const contentRef = React.useRef<HTMLDivElement>(null)

  const [progress, setProgress] = React.useState(0)
  const [headings, setHeadings] = React.useState<Heading[]>([])
  const [activeId, setActiveId] = React.useState("")
  const [size, setSize] = React.useState<ReaderSize>("md")
  const [font, setFont] = React.useState<ReaderFont>("sans")
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const storedSize = window.localStorage.getItem(SIZE_KEY)
        if (storedSize && SIZES.includes(storedSize as ReaderSize)) {
          setSize(storedSize as ReaderSize)
        }

        const storedFont = window.localStorage.getItem(FONT_KEY)
        if (storedFont === "sans" || storedFont === "serif") {
          setFont(storedFont)
        }
      } catch {
        /* storage may be unavailable */
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [])

  React.useEffect(() => {
    const root = contentRef.current

    if (!root) {
      return
    }

    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("h1, h2, h3, h4")
    )
    const seen = new Map<string, number>()

    const next: Heading[] = []

    for (const node of nodes) {
      const text = node.textContent?.trim() ?? ""

      if (!text) {
        continue
      }

      let id = node.id

      if (!id) {
        const base = slugify(text) || "section"
        const count = seen.get(base) ?? 0
        id = count === 0 ? base : `${base}-${count}`
        seen.set(base, count + 1)
        node.id = id
      }

      next.push({ id, text, level: Number(node.tagName[1]) })
    }

    setHeadings(next)
  }, [pathname])

  React.useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0

      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight

      setProgress(
        scrollable > 0
          ? Math.min(1, Math.max(0, window.scrollY / scrollable))
          : 0
      )

      if (headings.length === 0) {
        return
      }

      let current = headings[0].id

      for (const heading of headings) {
        const el = document.getElementById(heading.id)

        if (el && el.getBoundingClientRect().top <= 150) {
          current = heading.id
        }
      }

      setActiveId(current)
    }

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)

    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)

      if (frame) {
        window.cancelAnimationFrame(frame)
      }
    }
  }, [headings])

  const percent = Math.round(progress * 100)

  function changeSize(delta: number) {
    const index = SIZES.indexOf(size)
    const next = SIZES[Math.min(SIZES.length - 1, Math.max(0, index + delta))]

    setSize(next)

    try {
      window.localStorage.setItem(SIZE_KEY, next)
    } catch {
      /* storage may be unavailable */
    }
  }

  function changeFont(next: ReaderFont) {
    setFont(next)

    try {
      window.localStorage.setItem(FONT_KEY, next)
    } catch {
      /* storage may be unavailable */
    }
  }

  function scrollToHeading(
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) {
    event.preventDefault()

    const el = document.getElementById(id)

    if (!el) {
      return
    }

    el.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
    setActiveId(id)
    setOpen(false)
    window.history.replaceState(null, "", `#${id}`)
  }

  const controls = (
    <FontControls
      size={size}
      font={font}
      onSize={changeSize}
      onFont={changeFont}
    />
  )

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5"
      >
        <div
          className="h-full origin-left bg-foreground/70 will-change-transform"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <aside className="fixed top-24 right-6 z-30 hidden w-56 xl:block">
        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                Progress
              </span>
              <span className="text-sm font-medium tabular-nums">
                {percent}%
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground/40"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {headings.length > 0 ? (
            <nav aria-label="On this page">
              <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                On this page
              </p>
              <ul className="mt-2 max-h-[45vh] overflow-y-auto border-l border-border/70">
                {headings.map((heading) => (
                  <li key={heading.id}>
                    <a
                      href={`#${heading.id}`}
                      onClick={(event) => scrollToHeading(event, heading.id)}
                      style={{
                        paddingLeft: `${(heading.level - 1) * 10 + 12}px`,
                      }}
                      className={cn(
                        "-ml-px block border-l-2 py-1 pr-2 text-[12px] leading-snug transition-colors",
                        activeId === heading.id
                          ? "border-foreground text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {controls}
        </div>
      </aside>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Reading tools"
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-50 grid size-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-lg transition-colors hover:bg-muted xl:hidden"
      >
        {open ? <X className="size-5" /> : <ALargeSmall className="size-5" />}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="reader-panel"
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed right-5 bottom-20 z-50 max-h-[70vh] w-72 overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl xl:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Reading</span>
              <span className="text-sm font-medium tabular-nums">
                {percent}%
              </span>
            </div>

            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground/40"
                style={{ width: `${percent}%` }}
              />
            </div>

            {headings.length > 0 ? (
              <nav aria-label="On this page" className="mt-4">
                <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  On this page
                </p>
                <ul className="mt-2 max-h-40 overflow-y-auto border-l border-border/70">
                  {headings.map((heading) => (
                    <li key={heading.id}>
                      <a
                        href={`#${heading.id}`}
                        onClick={(event) => scrollToHeading(event, heading.id)}
                        style={{
                          paddingLeft: `${(heading.level - 1) * 10 + 12}px`,
                        }}
                        className={cn(
                          "-ml-px block border-l-2 py-1 pr-2 text-[12px] leading-snug transition-colors",
                          activeId === heading.id
                            ? "border-foreground text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}

            <div className="mt-4">{controls}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div
        ref={contentRef}
        data-reader-size={size}
        data-reader-font={font}
        style={{ "--reader-scale": SCALE[size] } as React.CSSProperties}
        className="mdx mt-8"
      >
        {children}
      </div>
    </>
  )
}
