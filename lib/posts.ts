import { prisma } from "@/lib/prisma"
import { countImages, MAX_IMAGES } from "@/lib/images"
import { DEFAULT_POST_FONT, isPostFont, type PostFont } from "@/lib/fonts"
import { preparePostAssets, syncPostAssets } from "@/lib/post-assets"
import { isValidSlug, slugify } from "@/lib/slug"
import { siteConfig } from "@/lib/site"

export { isValidSlug, slugify } from "@/lib/slug"

export type PostAuthor = {
  id: string
  name: string
  image: string | null
  handle: string | null
}

export type PostMeta = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  category: string
  draft: boolean
  locked: boolean
  welcome: boolean
  font: PostFont
  cover: string
  readingTime: number
  authorId: string | null
  author: PostAuthor | null
}

export type Post = {
  meta: PostMeta
  content: string
}

export type PostInput = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  category: string
  draft: boolean
  locked?: boolean
  font?: PostFont
  cover?: string
  content: string
  authorId: string
  previousSlug?: string
}

type PostRow = {
  slug: string
  title: string
  description: string
  content: string
  date: Date
  tags: string[]
  category: string
  draft: boolean
  locked: boolean
  welcome: boolean
  font: string
  cover: string | null
  readingTime: number
  authorId: string | null
  author: PostAuthor | null
}

const authorSelect = {
  author: {
    select: {
      id: true,
      name: true,
      image: true,
      handle: true,
    },
  },
} as const

const iddoAuthor: PostAuthor = {
  id: "iddo",
  name: siteConfig.author,
  image: siteConfig.logo,
  handle: null,
}

function toDateString(value: Date): string {
  return value.toISOString().slice(0, 10)
}

function toDate(value: string): Date {
  const parsed = new Date(`${value}T00:00:00.000Z`)

  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

export function readingTime(content: string): number {
  const words = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length

  return Math.max(1, Math.round(words / 200))
}

function toPostMeta(row: PostRow): PostMeta {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    date: toDateString(row.date),
    tags: row.tags,
    category: row.category,
    draft: row.draft,
    locked: row.locked,
    welcome: row.welcome,
    font: isPostFont(row.font) ? row.font : DEFAULT_POST_FONT,
    cover: row.cover ?? "",
    readingTime: row.readingTime,
    authorId: row.authorId,
    author: row.welcome ? iddoAuthor : row.author,
  }
}

function toPost(row: PostRow): Post {
  return {
    meta: toPostMeta(row),
    content: row.content,
  }
}

export async function getAllPosts(): Promise<Post[]> {
  const rows = await prisma.post.findMany({
    where: { draft: false, locked: false, welcome: false },
    include: authorSelect,
    orderBy: [{ date: "desc" }, { title: "asc" }],
  })

  return rows.map(toPost)
}

export async function getPostsByAuthor(
  authorId: string,
  options?: { viewerId?: string | null }
): Promise<Post[]> {
  const viewerId = options?.viewerId ?? null
  const rows = await prisma.post.findMany({
    where: {
      authorId,
      ...(viewerId === authorId ? {} : { draft: false, locked: false }),
    },
    include: authorSelect,
    orderBy: [{ date: "desc" }, { title: "asc" }],
  })

  return rows.map(toPost)
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!isValidSlug(slug)) {
    return null
  }

  const row = await prisma.post.findUnique({
    where: { slug },
    include: authorSelect,
  })

  return row ? toPost(row) : null
}

export async function postExists(slug: string): Promise<boolean> {
  if (!isValidSlug(slug)) {
    return false
  }

  const row = await prisma.post.findUnique({
    where: { slug },
    select: { id: true },
  })

  return Boolean(row)
}

export async function savePost(input: PostInput): Promise<PostMeta> {
  const slug = slugify(input.slug || input.title)

  if (!isValidSlug(slug)) {
    throw new Error("A valid slug is required.")
  }

  if (!input.title.trim()) {
    throw new Error("A title is required.")
  }

  if (!input.authorId) {
    throw new Error("You must be signed in to save an entry.")
  }

  if (countImages(input.content) > MAX_IMAGES) {
    throw new Error(`Entries can include up to ${MAX_IMAGES} images.`)
  }

  const cover = input.cover?.trim() ?? ""
  const data = {
    slug,
    title: input.title.trim(),
    description: input.description.trim(),
    date: toDate(input.date),
    category: input.category || "Writing",
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    draft: Boolean(input.draft),
    locked: Boolean(input.locked),
    welcome: false,
    font: input.font && isPostFont(input.font) ? input.font : DEFAULT_POST_FONT,
    cover: cover || null,
    content: input.content.trim(),
    readingTime: readingTime(input.content),
  }
  const assets = await preparePostAssets(cover, data.content)

  try {
    if (input.previousSlug) {
      const existing = await prisma.post.findUnique({
        where: { slug: input.previousSlug },
        select: { id: true, authorId: true },
      })

      if (!existing) {
        throw new Error("That entry no longer exists.")
      }

      if (existing.authorId !== input.authorId) {
        throw new Error("You can only edit your own entries.")
      }

      if (slug !== input.previousSlug && (await postExists(slug))) {
        throw new Error(`An entry with the slug "${slug}" already exists.`)
      }

      const row = await prisma.$transaction(async (tx) => {
        const updated = await tx.post.update({
          where: { id: existing.id },
          data,
          include: authorSelect,
        })

        await syncPostAssets(tx, existing.id, assets)

        return updated
      })

      return toPostMeta(row)
    }

    if (await postExists(slug)) {
      throw new Error(`An entry with the slug "${slug}" already exists.`)
    }

    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.post.create({
        data: {
          ...data,
          authorId: input.authorId,
        },
        include: authorSelect,
      })

      await syncPostAssets(tx, created.id, assets)

      return created
    })

    return toPostMeta(row)
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new Error(`An entry with the slug "${slug}" already exists.`)
    }

    throw error
  }
}

export async function deletePost(
  slug: string,
  authorId: string
): Promise<void> {
  if (!isValidSlug(slug)) {
    return
  }

  const existing = await prisma.post.findUnique({
    where: { slug },
    select: { id: true, authorId: true },
  })

  if (!existing) {
    return
  }

  if (existing.authorId !== authorId) {
    throw new Error("You can only delete your own entries.")
  }

  await prisma.post.delete({ where: { id: existing.id } })
}
