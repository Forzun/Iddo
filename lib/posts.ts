import fs from "node:fs/promises"
import path from "node:path"
import matter from "gray-matter"

import { countImages, MAX_IMAGES } from "@/lib/images"
import { DEFAULT_POST_FONT, isPostFont, type PostFont } from "@/lib/fonts"
import { isValidSlug, slugify } from "@/lib/slug"

export { isValidSlug, slugify } from "@/lib/slug"

export const POSTS_DIR = path.join(process.cwd(), "content", "posts")

export type PostMeta = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  category: string
  draft: boolean
  font: PostFont
  cover: string
  readingTime: number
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
  font?: PostFont
  cover?: string
  content: string
  previousSlug?: string
}

function toDateString(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === "string" && value.length > 0) {
    const parsed = new Date(value)

    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10)
    }

    return value
  }

  return new Date().toISOString().slice(0, 10)
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

export function readingTime(content: string): number {
  const words = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length

  return Math.max(1, Math.round(words / 200))
}

function parsePost(slug: string, raw: string): Post {
  const { data, content } = matter(raw)

  return {
    meta: {
      slug,
      title: typeof data.title === "string" ? data.title : slug,
      description: typeof data.description === "string" ? data.description : "",
      date: toDateString(data.date),
      tags: toStringArray(data.tags),
      category: typeof data.category === "string" ? data.category : "Writing",
      draft: data.draft === true,
      font: isPostFont(data.font) ? data.font : DEFAULT_POST_FONT,
      cover: typeof data.cover === "string" ? data.cover : "",
      readingTime: readingTime(content),
    },
    content: content.trim(),
  }
}

export async function getAllPosts(): Promise<Post[]> {
  let files: string[]

  try {
    files = await fs.readdir(POSTS_DIR)
  } catch {
    return []
  }

  const posts = await Promise.all(
    files
      .filter((file) => file.endsWith(".mdx"))
      .map(async (file) => {
        const slug = file.replace(/\.mdx$/, "")
        const raw = await fs.readFile(path.join(POSTS_DIR, file), "utf8")

        return parsePost(slug, raw)
      })
  )

  return posts.sort((a, b) => {
    const byDate = b.meta.date.localeCompare(a.meta.date)

    return byDate !== 0 ? byDate : a.meta.title.localeCompare(b.meta.title)
  })
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!isValidSlug(slug)) {
    return null
  }

  try {
    const raw = await fs.readFile(path.join(POSTS_DIR, `${slug}.mdx`), "utf8")

    return parsePost(slug, raw)
  } catch {
    return null
  }
}

export async function postExists(slug: string): Promise<boolean> {
  if (!isValidSlug(slug)) {
    return false
  }

  try {
    await fs.access(path.join(POSTS_DIR, `${slug}.mdx`))

    return true
  } catch {
    return false
  }
}

export async function savePost(input: PostInput): Promise<PostMeta> {
  const slug = slugify(input.slug || input.title)

  if (!isValidSlug(slug)) {
    throw new Error("A valid slug is required.")
  }

  if (!input.title.trim()) {
    throw new Error("A title is required.")
  }

  if (countImages(input.content) > MAX_IMAGES) {
    throw new Error(`Entries can include up to ${MAX_IMAGES} images.`)
  }

  await fs.mkdir(POSTS_DIR, { recursive: true })

  const cover = input.cover?.trim() ?? ""

  const frontmatter = {
    title: input.title.trim(),
    description: input.description.trim(),
    date: toDateString(input.date),
    category: input.category || "Writing",
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    draft: Boolean(input.draft),
    font: input.font && isPostFont(input.font) ? input.font : DEFAULT_POST_FONT,
    ...(cover ? { cover } : {}),
  }

  const file = matter.stringify(input.content.trim() + "\n", frontmatter)

  await fs.writeFile(path.join(POSTS_DIR, `${slug}.mdx`), file, "utf8")

  if (input.previousSlug && input.previousSlug !== slug) {
    await deletePost(input.previousSlug)
  }

  return {
    slug,
    title: frontmatter.title,
    description: frontmatter.description,
    date: frontmatter.date,
    tags: frontmatter.tags,
    category: frontmatter.category,
    draft: frontmatter.draft,
    font: frontmatter.font,
    cover,
    readingTime: readingTime(input.content),
  }
}

export async function deletePost(slug: string): Promise<void> {
  if (!isValidSlug(slug)) {
    return
  }

  try {
    await fs.unlink(path.join(POSTS_DIR, `${slug}.mdx`))
  } catch {
    // File already gone.
  }
}
