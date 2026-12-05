import { head } from "@vercel/blob"

import type { Prisma } from "@/app/generated/prisma/client"

const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com"
const URL_PATTERN = /https?:\/\/[^\s)"'<>\]]+/g

export type BlobAssetInput = {
  url: string
  pathname: string
}

export type PostAssetData = BlobAssetInput & {
  contentType: string
  size: number
}

export function isBlobUrl(value: string): boolean {
  try {
    const url = new URL(value)

    return (
      url.protocol === "https:" && url.hostname.endsWith(BLOB_HOST_SUFFIX)
    )
  } catch {
    return false
  }
}

export function pathnameFromBlobUrl(value: string): string | null {
  try {
    const url = new URL(value)

    if (url.protocol !== "https:" || !url.hostname.endsWith(BLOB_HOST_SUFFIX)) {
      return null
    }

    return url.pathname.replace(/^\/+/, "")
  } catch {
    return null
  }
}

export function extractBlobAssets(
  cover: string,
  content: string
): BlobAssetInput[] {
  const assets = new Map<string, BlobAssetInput>()

  for (const text of [cover, content]) {
    for (const match of text.match(URL_PATTERN) ?? []) {
      const url = match.replace(/[.,;:]+$/, "")
      const pathname = pathnameFromBlobUrl(url)

      if (!pathname || assets.has(pathname)) continue

      assets.set(pathname, { url, pathname })
    }
  }

  return [...assets.values()]
}

export async function preparePostAssets(
  cover: string,
  content: string
): Promise<PostAssetData[]> {
  const assets = extractBlobAssets(cover, content)

  if (assets.length === 0) {
    return []
  }

  try {
    const token = process.env.BLOB_READ_WRITE_TOKEN

    return await Promise.all(
      assets.map(async (asset) => {
        const blob = await head(asset.url, token ? { token } : undefined)

        return {
          url: blob.url,
          pathname: blob.pathname,
          contentType: blob.contentType,
          size: blob.size,
        }
      })
    )
  } catch {
    throw new Error("Could not verify one of the uploaded images.")
  }
}

export async function syncPostAssets(
  tx: Prisma.TransactionClient,
  postId: string,
  assets: PostAssetData[]
): Promise<void> {
  const existing = await tx.postAsset.findMany({
    where: { postId },
    select: { pathname: true },
  })
  const existingPathnames = new Set(existing.map((asset) => asset.pathname))
  const currentPathnames = new Set(assets.map((asset) => asset.pathname))
  const removed = [...existingPathnames].filter(
    (pathname) => !currentPathnames.has(pathname)
  )
  const added = assets.filter((asset) => !existingPathnames.has(asset.pathname))

  if (removed.length > 0) {
    await tx.postAsset.deleteMany({
      where: { postId, pathname: { in: removed } },
    })
  }

  if (added.length > 0) {
    await tx.postAsset.createMany({
      data: added.map((asset) => ({ ...asset, postId })),
    })
  }
}
