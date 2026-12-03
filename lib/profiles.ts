import { prisma } from "@/lib/prisma"
import { isValidSlug, slugify } from "@/lib/slug"

export type Profile = {
  id: string
  name: string
  image: string | null
  handle: string
  createdAt: Date
}

function handleBase(name: string, email: string) {
  const namePart = slugify(name).slice(0, 24)
  const emailPart = slugify(email.split("@")[0] ?? "").slice(0, 24)

  return namePart || emailPart || "writer"
}

export async function ensureUserHandle(user: {
  id: string
  name: string
  email: string
}): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { id: user.id },
    select: { handle: true },
  })

  if (!existing) {
    throw new Error("User not found.")
  }

  if (existing.handle && isValidSlug(existing.handle)) {
    return existing.handle
  }

  const base = handleBase(user.name, user.email)
  const idSuffix = slugify(user.id).slice(0, 6)

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate =
      attempt === 0
        ? base
        : attempt === 1 && idSuffix
          ? `${base}-${idSuffix}`
          : `${base}-${attempt + 1}`

    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { handle: candidate },
      })

      return candidate
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") {
        throw error
      }
    }
  }

  const fallback = `writer-${slugify(user.id).slice(0, 8) || "profile"}`
  await prisma.user.update({
    where: { id: user.id },
    data: { handle: fallback },
  })

  return fallback
}

export async function getProfileByHandle(
  handle: string
): Promise<Profile | null> {
  if (!isValidSlug(handle)) {
    return null
  }

  const profile = await prisma.user.findUnique({
    where: { handle },
    select: {
      id: true,
      name: true,
      image: true,
      handle: true,
      createdAt: true,
    },
  })

  return profile ? { ...profile, handle: profile.handle ?? handle } : null
}
