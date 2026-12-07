"use client"

import * as React from "react"
import { ViewTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  BadgeCheck,
  Clock,
  LockKeyhole,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react"

import type { PostMeta } from "@/lib/posts"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

type Sort = "newest" | "oldest" | "longest"

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) {
    return date
  }

  const month = parsed.toLocaleString("en-US", { month: "short" })
  const year = String(parsed.getFullYear()).slice(-2)

  return `${month} ${parsed.getDate()}, ${year}`
}

function AuthorBadge({ author }: { author: PostMeta["author"] }) {
  const name = author?.name ?? siteConfig.author
  const initial = name.charAt(0).toUpperCase()
  const content = (
    <>
      <span className="relative grid size-5 place-items-center overflow-hidden rounded-full bg-foreground text-[10px] font-bold text-background ring-2 ring-background">
        {author?.image ? (
          <Image
            src={author.image}
            alt=""
            fill
            sizes="20px"
            className="object-cover"
          />
        ) : (
          initial
        )}
      </span>
      <span className="font-medium text-foreground/85">{name}</span>
      <BadgeCheck
        className="size-3.5 text-muted-foreground"
        strokeWidth={2.5}
      />
    </>
  )

  if (author?.handle) {
    return (
      <Link
        href={`/u/${author.handle}`}
        className="relative z-10 flex items-center gap-1.5 transition-colors hover:text-foreground"
      >
        {content}
      </Link>
    )
  }

  return <div className="flex items-center gap-1.5">{content}</div>
}

function Pill({
  active,
  children,
  onClick,
}: {
  active?: boolean
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      data-highlight-pill
      onClick={onClick}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border/70 bg-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

type HighlightRect = { x: number; y: number; width: number; height: number }

function HoverHighlight({
  selector,
  persistOnGap = false,
  className,
  highlightClassName,
  resetKey,
  children,
}: {
  selector: string
  persistOnGap?: boolean
  className?: string
  highlightClassName: string
  resetKey?: string
  children: React.ReactNode
}) {
  const reduceMotion = useReducedMotion()
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [highlight, setHighlight] = React.useState<HighlightRect | null>(null)
  const hoveredRef = React.useRef<HTMLElement | null>(null)
  const highlightRef = React.useRef<HighlightRect | null>(null)
  const pointerRef = React.useRef<{ x: number; y: number } | null>(null)

  const applyHover = React.useCallback((element: HTMLElement | null) => {
    const container = containerRef.current

    if (!element || !container) {
      if (hoveredRef.current === null) return

      hoveredRef.current = null
      highlightRef.current = null
      setHighlight(null)
      return
    }

    const containerRect = container.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    const next = {
      x: rect.left - containerRect.left,
      y: rect.top - containerRect.top,
      width: rect.width,
      height: rect.height,
    }
    const previous = highlightRef.current
    const unchanged =
      element === hoveredRef.current &&
      previous &&
      Math.abs(previous.x - next.x) < 0.5 &&
      Math.abs(previous.y - next.y) < 0.5 &&
      Math.abs(previous.width - next.width) < 0.5 &&
      Math.abs(previous.height - next.height) < 0.5

    if (unchanged) return

    hoveredRef.current = element
    highlightRef.current = next
    setHighlight(next)
  }, [])

  const handlePointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "touch") return

      pointerRef.current = { x: event.clientX, y: event.clientY }

      const element = (event.target as HTMLElement).closest<HTMLElement>(
        selector
      )

      if (element) {
        applyHover(element)
      } else if (!persistOnGap) {
        applyHover(null)
      }
    },
    [applyHover, persistOnGap, selector]
  )

  const handlePointerLeave = React.useCallback(() => {
    pointerRef.current = null
    applyHover(null)
  }, [applyHover])

  React.useEffect(() => {
    pointerRef.current = null
    applyHover(null)
  }, [applyHover, resetKey])

  React.useEffect(() => {
    const container = containerRef.current

    if (!container) return

    const syncHover = () => {
      const point = pointerRef.current

      if (!point) return

      const element = document.elementFromPoint(point.x, point.y)
      const match = element?.closest<HTMLElement>(selector) ?? null

      if (match && container.contains(match)) {
        applyHover(match)
      } else if (!persistOnGap) {
        applyHover(null)
      }
    }

    window.addEventListener("scroll", syncHover, { passive: true })
    window.addEventListener("resize", syncHover)
    container.addEventListener("scroll", syncHover, { passive: true })

    return () => {
      window.removeEventListener("scroll", syncHover)
      window.removeEventListener("resize", syncHover)
      container.removeEventListener("scroll", syncHover)
    }
  }, [applyHover, persistOnGap, selector])

  return (
    <div
      ref={containerRef}
      className={cn("relative isolate", className)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <FloatingHighlight
        highlight={highlight}
        reduceMotion={reduceMotion}
        className={highlightClassName}
      />
      {children}
    </div>
  )
}

function FloatingHighlight({
  highlight,
  reduceMotion,
  className,
}: {
  highlight: HighlightRect | null
  reduceMotion: boolean | null
  className: string
}) {
  return (
    <AnimatePresence>
      {highlight ? (
        <motion.div
          data-slot="hover-highlight"
          aria-hidden
          initial={
            reduceMotion
              ? false
              : {
                  opacity: 0,
                  scale: 0.985,
                  x: highlight.x,
                  y: highlight.y,
                  width: highlight.width,
                  height: highlight.height,
                }
          }
          animate={{
            opacity: 1,
            scale: 1,
            x: highlight.x,
            y: highlight.y,
            width: highlight.width,
            height: highlight.height,
          }}
          exit={
            reduceMotion
              ? undefined
              : {
                  opacity: 0,
                  scale: 0.985,
                  transition: { duration: 0.14, ease: "easeOut" },
                }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  type: "spring",
                  stiffness: 420,
                  damping: 36,
                  mass: 0.7,
                  opacity: { duration: 0.16, ease: "easeOut" },
                  scale: { duration: 0.16, ease: "easeOut" },
                }
          }
          className={cn(
            "pointer-events-none absolute top-0 left-0 -z-10",
            className
          )}
        />
      ) : null}
    </AnimatePresence>
  )
}

export function PostFeed({
  posts,
  showAuthor = true,
}: {
  posts: PostMeta[]
  showAuthor?: boolean
}) {
  const [activeCategory, setActiveCategory] = React.useState("Latest")
  const [sort, setSort] = React.useState<Sort>("newest")
  const [query, setQuery] = React.useState("")
  const [activeTag, setActiveTag] = React.useState<string | null>(null)
  const [showFilters, setShowFilters] = React.useState(false)

  const postCategories = React.useMemo(
    () => Array.from(new Set(posts.map((post) => post.category))),
    [posts]
  )

  const allTags = React.useMemo(
    () => Array.from(new Set(posts.flatMap((post) => post.tags))).sort(),
    [posts]
  )

  const filtered = React.useMemo(() => {
    const search = query.trim().toLowerCase()

    const list = posts.filter((post) => {
      if (activeCategory !== "Latest" && post.category !== activeCategory) {
        return false
      }

      if (activeTag && !post.tags.includes(activeTag)) {
        return false
      }

      if (!search) {
        return true
      }

      return [post.title, post.description, post.category, ...post.tags]
        .join(" ")
        .toLowerCase()
        .includes(search)
    })

    return [...list].sort((a, b) => {
      if (sort === "oldest") {
        return a.date.localeCompare(b.date)
      }

      if (sort === "longest") {
        return b.readingTime - a.readingTime
      }

      return b.date.localeCompare(a.date)
    })
  }, [posts, activeCategory, activeTag, query, sort])

  return (
    <div className="mt-10">
      <div className="flex flex-col gap-3">
        <HoverHighlight
          selector="[data-highlight-pill]"
          persistOnGap
          className="flex [scrollbar-width:none] items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden"
          highlightClassName="rounded-full bg-muted"
        >
          <Pill
            active={activeCategory === "Latest"}
            onClick={() => setActiveCategory("Latest")}
          >
            Latest
          </Pill>
          {postCategories.map((category) => (
            <Pill
              key={category}
              active={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </Pill>
          ))}
          <button
            type="button"
            data-highlight-pill
            onClick={() => setShowFilters((value) => !value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
              showFilters || activeTag
                ? "border-foreground/30 bg-foreground/10 text-foreground"
                : "border-border/70 bg-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="size-3.5" />
            Filters
            {activeTag ? (
              <span className="rounded-full bg-foreground/15 px-1.5 text-[10px]">
                1
              </span>
            ) : null}
          </button>
        </HoverHighlight>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes, systems, ideas..."
            className="h-10 w-full rounded-full border border-border/70 bg-muted pr-10 pl-9 text-sm transition-colors outline-none placeholder:text-muted-foreground/70 focus:border-foreground/40"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        {showFilters ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card/40 p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Tags
              </span>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setActiveTag((current) => (current === tag ? null : tag))
                  }
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                    activeTag === tag
                      ? "border-foreground/30 bg-foreground/10 text-foreground"
                      : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  #{tag}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Sort
              </span>
              {(
                [
                  ["newest", "Newest"],
                  ["oldest", "Oldest"],
                  ["longest", "Long read"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSort(value)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                    sort === value
                      ? "border-foreground/30 bg-foreground/10 text-foreground"
                      : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <HoverHighlight
        selector="article"
        className="mt-2"
        highlightClassName="rounded-xl bg-foreground/5 ring-1 ring-border/70"
        resetKey={`${activeCategory}|${sort}|${query}|${activeTag ?? ""}`}
      >
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-border/70 px-6 py-16 text-center">
            <p className="text-sm font-medium">Nothing here yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different filter, or start something new.
            </p>
            <Link
              href="/write"
              className="mt-4 inline-flex text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/70"
            >
              Write a new entry →
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {filtered.map((post) => (
              <article
                key={post.slug}
                data-slug={post.slug}
                className="relative -mx-4 rounded-xl px-4 py-6"
              >
                <Link
                  href={`/posts/${post.slug}`}
                  className="absolute inset-0 z-0"
                  aria-label={post.title}
                />

                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <ViewTransition
                      name={`post-title-${post.slug}`}
                      share="morph"
                      default="none"
                    >
                      <h2 className="text-[16.5px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
                        {post.title}
                      </h2>
                    </ViewTransition>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {post.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                      {showAuthor ? (
                        <>
                          <AuthorBadge author={post.author} />
                          <span className="text-border">/</span>
                        </>
                      ) : null}
                      <span>{formatDate(post.date)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {post.readingTime} min
                      </span>
                      {post.welcome ? (
                        <span className="rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Start here
                        </span>
                      ) : null}
                      {post.draft ? (
                        <span className="rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Draft
                        </span>
                      ) : null}
                      {post.locked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <LockKeyhole className="size-2.5" />
                          Locked
                        </span>
                      ) : null}
                    </div>

                    <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] text-foreground/80">
                        {post.category}
                      </span>
                      {post.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setActiveTag(tag)}
                          className="rounded-md border border-border/60 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {post.cover ? (
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted sm:h-20 sm:w-28">
                      <Image
                        src={post.cover}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 112px, 80px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </HoverHighlight>
    </div>
  )
}
