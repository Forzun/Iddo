"use client"

import * as React from "react"
import Link from "next/link"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react"
import {
  ArrowUpRight,
  BadgeCheck,
  Clock,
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

function AuthorBadge() {
  return (
    <div className="flex items-center gap-1.5">
      <span className="grid size-5 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background ring-2 ring-background">
        {siteConfig.author.charAt(0).toUpperCase()}
      </span>
      <span className="font-medium text-foreground/85">{siteConfig.author}</span>
      <BadgeCheck className="size-3.5 text-muted-foreground" strokeWidth={2.5} />
    </div>
  )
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
      onClick={onClick}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border/70 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

export function PostFeed({ posts }: { posts: PostMeta[] }) {
  const reduceMotion = useReducedMotion()
  const [isFollowing, setIsFollowing] = React.useState(false)
  const followingRef = React.useRef(false)
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, {
    stiffness: 500,
    damping: 40,
    mass: 0.4,
  })
  const smoothY = useSpring(pointerY, {
    stiffness: 500,
    damping: 40,
    mass: 0.4,
  })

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

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return

    const overPost = (event.target as HTMLElement).closest("article")

    if (!overPost) {
      if (followingRef.current) {
        followingRef.current = false
        setIsFollowing(false)
      }
      return
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const nextX = event.clientX - rect.left
    const nextY = event.clientY - rect.top

    if (!followingRef.current) {
      followingRef.current = true
      setIsFollowing(true)
      pointerX.jump(nextX)
      pointerY.jump(nextY)
      smoothX.jump(nextX)
      smoothY.jump(nextY)
      return
    }

    pointerX.set(nextX)
    pointerY.set(nextY)
  }

  function handlePointerLeave() {
    if (!followingRef.current) return

    followingRef.current = false
    setIsFollowing(false)
  }

  return (
    <div className="mt-10">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
            onClick={() => setShowFilters((value) => !value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
              showFilters || activeTag
                ? "border-foreground/30 bg-foreground/10 text-foreground"
                : "border-border/70 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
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
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes, systems, ideas..."
            className="h-10 w-full rounded-full border border-border/70 bg-card/60 pr-10 pl-9 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/40 focus:bg-card"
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

      <div
        className="relative mt-2"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <motion.div
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-20"
          style={{
            x: reduceMotion ? pointerX : smoothX,
            y: reduceMotion ? pointerY : smoothY,
          }}
        >
          <div className="absolute -translate-x-1/2 -translate-y-1/2">
            <motion.div
              data-slot="post-cursor"
              initial={false}
              animate={{
                opacity: isFollowing ? 1 : 0,
                scale: isFollowing ? 1 : 0.8,
              }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium whitespace-nowrap text-background shadow-lg shadow-black/40"
            >
              <ArrowUpRight className="size-3.5" />
              Read
            </motion.div>
          </div>
        </motion.div>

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
              <motion.article
                key={post.slug}
                initial="rest"
                animate="rest"
                whileHover="hover"
                variants={{
                  rest: { y: 0 },
                  hover: { y: reduceMotion ? 0 : -3 },
                }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="group relative -mx-4 rounded-xl px-4 py-6 transition-colors hover:bg-card/40"
              >
                <span
                  aria-hidden
                  className="absolute top-1/2 left-0 h-10 w-0.5 -translate-y-1/2 scale-y-50 rounded-full bg-foreground/40 opacity-0 transition-all duration-200 group-hover:scale-y-100 group-hover:opacity-100"
                />
                <Link
                  href={`/posts/${post.slug}`}
                  className="absolute inset-0 z-0"
                  aria-label={post.title}
                />

                <h2 className="text-[16.5px] leading-snug font-semibold tracking-[-0.01em] text-foreground transition-colors group-hover:underline group-hover:decoration-muted-foreground group-hover:underline-offset-4">
                  {post.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {post.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                  <AuthorBadge />
                  <span className="text-border">/</span>
                  <span>{formatDate(post.date)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" />
                    {post.readingTime} min
                  </span>
                  {post.draft ? (
                    <span className="rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Draft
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
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
