"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { X } from "lucide-react"

import type { PostFont } from "@/lib/fonts"
import { cn } from "@/lib/utils"

type ReaderSize = "sm" | "md" | "lg" | "xl"
type ReaderFont = "post" | "sans" | "serif"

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
const READER_FONTS: { value: ReaderFont; label: string }[] = [
  { value: "post", label: "Post" },
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
]
const SIZE_KEY = "iddo:reader-size"
const FONT_KEY = "iddo:reader-font"

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
}

function ProgressRing({
  progress,
  size = 22,
  stroke = 2,
}: {
  progress: number
  size?: number
  stroke?: number
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(1, Math.max(0, progress)))

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 -rotate-90"
      aria-hidden
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.18}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
      />
    </svg>
  )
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
    "grid h-8 place-items-center rounded-lg border border-border/70 px-2 text-xs font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"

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
            className={cn(stepClass, "flex-1")}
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
            className={cn(stepClass, "flex-1")}
          >
            A+
          </button>
        </div>
      </div>

      <div>
        <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
          Typeface
        </p>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {READER_FONTS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => onFont(item.value)}
              aria-pressed={font === item.value}
              className={cn(
                stepClass,
                item.value === "serif" && "font-serif",
                font === item.value &&
                  "border-foreground/40 bg-muted text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PostReader({
  title,
  font: postFont,
  children,
}: {
  title: string
  font: PostFont
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const contentRef = React.useRef<HTMLDivElement>(null)

  const [progress, setProgress] = React.useState(0)
  const [headings, setHeadings] = React.useState<Heading[]>([])
  const [activeId, setActiveId] = React.useState("")
  const [size, setSize] = React.useState<ReaderSize>("md")
  const [font, setFont] = React.useState<ReaderFont>("post")
  const [collapsed, setCollapsed] = React.useState(true)
  const [hidden, setHidden] = React.useState(false)
  const [panelOpen, setPanelOpen] = React.useState(false)

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const storedSize = window.localStorage.getItem(SIZE_KEY)
        if (storedSize && SIZES.includes(storedSize as ReaderSize)) {
          setSize(storedSize as ReaderSize)
        }

        const storedFont = window.localStorage.getItem(FONT_KEY)
        if (
          storedFont &&
          READER_FONTS.some((item) => item.value === storedFont)
        ) {
          setFont(storedFont as ReaderFont)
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
  const barTransition = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 320, damping: 40, mass: 0.4 } as const)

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

  function expand() {
    setHidden(false)
    setCollapsed(false)

    if (window.matchMedia("(max-width: 1279px)").matches) {
      setPanelOpen(true)
    }
  }

  function collapse() {
    setCollapsed(true)
    setPanelOpen(false)
  }

  function hide() {
    setHidden(true)
    setCollapsed(true)
    setPanelOpen(false)
  }

  function show() {
    setHidden(false)
    setCollapsed(true)
    setPanelOpen(false)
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
    setPanelOpen(false)

    if (window.matchMedia("(max-width: 1279px)").matches) {
      setCollapsed(true)
    }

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
      {!hidden && !collapsed ? (
        <aside className="fixed top-24 right-6 z-30 hidden w-56 xl:block">
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Progress
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium tabular-nums">
                    {percent}%
                  </span>
                  <button
                    type="button"
                    onClick={collapse}
                    aria-label="Close reading tools"
                    className="grid size-5 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={false}
                  animate={{ width: `${percent}%` }}
                  transition={barTransition}
                  className="h-full rounded-full bg-foreground/40"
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
      ) : null}

      <AnimatePresence>
        {!hidden && !collapsed && panelOpen ? (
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
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium tabular-nums">
                  {percent}%
                </span>
                <button
                  type="button"
                  onClick={collapse}
                  aria-label="Close reading tools"
                  className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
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

      {!hidden ? (
        <div
          className={cn(
            "fixed bottom-5 left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card/95 py-1.5 pr-4 pl-2 shadow-xl backdrop-blur",
            collapsed ? "flex" : "flex xl:hidden"
          )}
        >
          <button
            type="button"
            onClick={hide}
            aria-label="Hide reading progress"
            className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground/10 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
          <button
            type="button"
            onClick={expand}
            aria-label={`Open reading tools, ${percent}% read`}
            className="flex min-w-0 items-center gap-2.5 rounded-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <span className="max-w-[55vw] truncate text-xs font-medium sm:max-w-xs">
              {title}
            </span>
            <ProgressRing progress={progress} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={show}
          aria-label="Show reading progress"
          className="fixed right-5 bottom-5 z-50 grid size-10 place-items-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-lg backdrop-blur transition-colors hover:text-foreground"
        >
          <ProgressRing progress={progress} size={20} />
        </button>
      )}

      <div
        ref={contentRef}
        data-reader-size={size}
        data-reader-font={font}
        data-post-font={postFont}
        style={{ "--reader-scale": SCALE[size] } as React.CSSProperties}
        className="mdx mt-8"
      >
        {children}
      </div>
    </>
  )
}
