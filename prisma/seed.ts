import "dotenv/config"

import fs from "node:fs/promises"
import path from "node:path"

import { PrismaPg } from "@prisma/adapter-pg"
import matter from "gray-matter"

import { PrismaClient } from "../app/generated/prisma/client"
import { DEFAULT_POST_FONT, isPostFont } from "../lib/fonts"

const POSTS_DIR = path.join(process.cwd(), "content", "posts")
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set")
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
})

function toDate(value: unknown): Date {
  const raw =
    value instanceof Date
      ? value.toISOString().slice(0, 10)
      : typeof value === "string" && value.length > 0
        ? value
        : new Date().toISOString().slice(0, 10)
  const parsed = new Date(`${raw}T00:00:00.000Z`)

  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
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

function readingTime(content: string): number {
  const words = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length

  return Math.max(1, Math.round(words / 200))
}

async function main() {
  const files = await fs.readdir(POSTS_DIR)
  let imported = 0

  for (const file of files) {
    if (!file.endsWith(".mdx")) continue

    const slug = file.replace(/\.mdx$/, "")
    const raw = await fs.readFile(path.join(POSTS_DIR, file), "utf8")
    const { data, content } = matter(raw)
    const body = content.trim()

    await prisma.post.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title: typeof data.title === "string" ? data.title : slug,
        description:
          typeof data.description === "string" ? data.description : "",
        content: body,
        date: toDate(data.date),
        category:
          typeof data.category === "string" ? data.category : "Writing",
        tags: toStringArray(data.tags),
        draft: data.draft === true,
        font: isPostFont(data.font) ? data.font : DEFAULT_POST_FONT,
        cover: typeof data.cover === "string" && data.cover ? data.cover : null,
        readingTime: readingTime(body),
        authorId: null,
      },
    })

    imported += 1
  }

  console.log(`Seeded ${imported} MDX post${imported === 1 ? "" : "s"}.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
