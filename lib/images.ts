export const MAX_IMAGES = 5
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export const IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
} as const

export type ImageType = keyof typeof IMAGE_TYPES

export const IMAGE_ACCEPT = Object.keys(IMAGE_TYPES).join(",")

export const UPLOAD_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|gif|avif)$/i

const EXTENSION_TYPES: Record<string, ImageType> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
}

export function contentTypeForUpload(name: string): ImageType | null {
  const extension = name.split(".").pop()?.toLowerCase()

  return extension ? (EXTENSION_TYPES[extension] ?? null) : null
}

export function isAllowedImageType(type: string): type is ImageType {
  return type in IMAGE_TYPES
}

export function countImages(content: string): number {
  const prose = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`\n]*`/g, " ")

  const inline = prose.match(/!\[[^\]]*\]\([^)]*\)/g)?.length ?? 0
  const reference = prose.match(/!\[[^\]]*\]\[[^\]]*\]/g)?.length ?? 0
  const html = prose.match(/<img\b[^>]*>/gi)?.length ?? 0

  return inline + reference + html
}
