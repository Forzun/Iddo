export const POST_FONTS = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
] as const

export type PostFont = (typeof POST_FONTS)[number]["value"]

export const DEFAULT_POST_FONT: PostFont = "sans"

export function isPostFont(value: unknown): value is PostFont {
  return POST_FONTS.some((font) => font.value === value)
}
