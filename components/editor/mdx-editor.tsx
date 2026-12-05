"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { evaluate } from "@mdx-js/mdx"
import { upload } from "@vercel/blob/client"
import * as runtime from "react/jsx-runtime"
import remarkGfm from "remark-gfm"
import {
  AlertCircle,
  Bold,
  CalendarDays,
  Check,
  Code,
  Code2,
  Columns2,
  Eye,
  FileText,
  Folder,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  Loader2,
  LockKeyhole,
  Minus,
  PenLine,
  Quote,
  Save,
  Tag,
  Trash2,
  Type,
} from "lucide-react"

import { mdxComponents } from "@/components/mdx-content"
import { Button, buttonVariants } from "@/components/interior/button"
import { POST_FONTS, type PostFont } from "@/lib/fonts"
import {
  countImages,
  IMAGE_ACCEPT,
  IMAGE_TYPES,
  isAllowedImageType,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
} from "@/lib/images"
import { categories } from "@/lib/site"
import { slugify } from "@/lib/slug"
import { cn } from "@/lib/utils"

export type EditorInitialPost = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  category: string
  draft: boolean
  locked: boolean
  font: PostFont
  cover: string
  content: string
}

type Mode = "write" | "split" | "preview"

const STARTER = `## Start here

This is a **live MDX canvas**. Edit on the left, preview on the right.

- Write in Markdown
- Use \`inline code\` or fenced code blocks
- Drop in components like <Callout type="tip">anything is possible</Callout>

> Saved as \`content/posts/<slug>.mdx\` when you hit save.

\`\`\`ts
const idea = "ship it"
console.log(idea)
\`\`\`
`

function today() {
  return new Date().toISOString().slice(0, 10)
}

function FormatButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  )
}

export function MdxEditor({ initial }: { initial: EditorInitialPost | null }) {
  const router = useRouter()
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const imageInputRef = React.useRef<HTMLInputElement>(null)
  const coverInputRef = React.useRef<HTMLInputElement>(null)

  const [title, setTitle] = React.useState(initial?.title ?? "")
  const [description, setDescription] = React.useState(
    initial?.description ?? ""
  )
  const [date, setDate] = React.useState(initial?.date ?? today())
  const [category, setCategory] = React.useState(initial?.category ?? "Writing")
  const [tagsText, setTagsText] = React.useState(initial?.tags.join(", ") ?? "")
  const [slug, setSlug] = React.useState(initial?.slug ?? "")
  const [draft, setDraft] = React.useState(initial?.draft ?? false)
  const [locked, setLocked] = React.useState(initial?.locked ?? false)
  const [font, setFont] = React.useState<PostFont>(initial?.font ?? "sans")
  const [cover, setCover] = React.useState(initial?.cover ?? "")
  const [content, setContent] = React.useState(initial?.content ?? STARTER)
  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial))

  const [mode, setMode] = React.useState<Mode>("split")
  const [saving, setSaving] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)
  const [uploadingCover, setUploadingCover] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [saved, setSaved] = React.useState(false)

  const [previewNode, setPreviewNode] = React.useState<React.ReactNode>(null)
  const [previewError, setPreviewError] = React.useState<string | null>(null)
  const [compiling, setCompiling] = React.useState(true)

  const tags = React.useMemo(
    () =>
      tagsText
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    [tagsText]
  )

  const words = React.useMemo(
    () => content.split(/\s+/).filter(Boolean).length,
    [content]
  )
  const minutes = Math.max(1, Math.round(words / 200))

  const imageCount = React.useMemo(() => countImages(content), [content])
  const imageLimitReached = imageCount >= MAX_IMAGES

  const snapshot = JSON.stringify({
    title,
    description,
    date,
    category,
    tagsText,
    slug,
    draft,
    locked,
    font,
    cover,
    content,
  })
  const [baseline, setBaseline] = React.useState(snapshot)
  const dirty = snapshot !== baseline

  React.useEffect(() => {
    let active = true

    const timer = setTimeout(async () => {
      if (!active) return

      setCompiling(true)

      try {
        const { default: MDXContent } = await evaluate(
          content.trim() || "_Nothing here yet._",
          {
            ...runtime,
            remarkPlugins: [remarkGfm],
          }
        )

        if (!active) return

        setPreviewNode(<MDXContent components={mdxComponents} />)
        setPreviewError(null)
      } catch (compileError) {
        if (!active) return

        setPreviewError(
          compileError instanceof Error
            ? compileError.message
            : "Could not compile this MDX."
        )
      } finally {
        if (active) setCompiling(false)
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [content])

  React.useEffect(() => {
    if (!dirty) return

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handler)

    return () => window.removeEventListener("beforeunload", handler)
  }, [dirty])

  function onTitleChange(value: string) {
    setTitle(value)
    setSaved(false)

    if (!slugTouched) {
      setSlug(slugify(value))
    }
  }

  function wrapSelection(prefix: string, suffix: string, placeholder: string) {
    const element = textareaRef.current

    if (!element) return

    const start = element.selectionStart
    const end = element.selectionEnd
    const selected = content.slice(start, end) || placeholder
    const next =
      content.slice(0, start) + prefix + selected + suffix + content.slice(end)

    setContent(next)
    setSaved(false)

    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      )
    })
  }

  function prefixLine(prefix: string) {
    const element = textareaRef.current

    if (!element) return

    const start = element.selectionStart
    const lineStart = content.lastIndexOf("\n", start - 1) + 1
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart)

    setContent(next)
    setSaved(false)

    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(start + prefix.length, start + prefix.length)
    })
  }

  function insertAtCursor(text: string, block = false) {
    const element = textareaRef.current
    const current = element?.value ?? content
    const start = element?.selectionStart ?? current.length
    const end = element?.selectionEnd ?? start
    let insert = text

    if (block) {
      const before = current.slice(0, start)
      const after = current.slice(end)
      const prefix =
        before === "" || before.endsWith("\n\n")
          ? ""
          : before.endsWith("\n")
            ? "\n"
            : "\n\n"
      const suffix =
        after === "" || after.startsWith("\n\n")
          ? ""
          : after.startsWith("\n")
            ? "\n"
            : "\n\n"

      insert = `${prefix}${text}${suffix}`
    }

    const next = current.slice(0, start) + insert + current.slice(end)

    setContent(next)
    setSaved(false)

    requestAnimationFrame(() => {
      const field = textareaRef.current

      if (!field) return

      field.focus()
      const cursor = start + insert.length
      field.setSelectionRange(cursor, cursor)
    })
  }

  function handleImageClick() {
    if (uploading) return

    if (imageLimitReached) {
      setError(`You can add up to ${MAX_IMAGES} images per entry.`)
      return
    }

    setError(null)
    imageInputRef.current?.click()
  }

  async function uploadImage(file: File): Promise<string | null> {
    if (!isAllowedImageType(file.type)) {
      setError("Only PNG, JPEG, WebP, GIF, and AVIF images can be uploaded.")
      return null
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError(
        `Images must be ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB or smaller.`
      )
      return null
    }

    try {
      const blob = await upload(
        `uploads/${crypto.randomUUID()}.${IMAGE_TYPES[file.type]}`,
        file,
        {
          access: "public",
          handleUploadUrl: "/api/uploads",
        }
      )

      return blob.url
    } catch (uploadError) {
      setError(
        uploadError instanceof Error && uploadError.message
          ? uploadError.message
          : "Could not upload this image."
      )
      return null
    }
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    if (countImages(content) >= MAX_IMAGES) {
      setError(`You can add up to ${MAX_IMAGES} images per entry.`)
      return
    }

    setUploading(true)
    setError(null)

    const url = await uploadImage(file)

    if (url) {
      const alt =
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[[\]]/g, "")
          .trim() || "image"

      insertAtCursor(`![${alt}](${url})`, true)
    }

    setUploading(false)
  }

  function handleCoverClick() {
    if (uploadingCover) return

    setError(null)
    coverInputRef.current?.click()
  }

  async function handleCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    setUploadingCover(true)
    setError(null)

    const url = await uploadImage(file)

    if (url) {
      setCover(url)
      setSaved(false)
    }

    setUploadingCover(false)
  }

  function removeCover() {
    setCover("")
    setSaved(false)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const meta = event.metaKey || event.ctrlKey

    if (meta && event.key.toLowerCase() === "s") {
      event.preventDefault()
      void save()
      return
    }

    if (meta && event.key.toLowerCase() === "b") {
      event.preventDefault()
      wrapSelection("**", "**", "bold text")
      return
    }

    if (meta && event.key.toLowerCase() === "i") {
      event.preventDefault()
      wrapSelection("_", "_", "italic text")
      return
    }

    if (meta && event.key.toLowerCase() === "e") {
      event.preventDefault()
      wrapSelection("`", "`", "code")
      return
    }

    if (event.key === "Tab") {
      event.preventDefault()

      const element = event.currentTarget
      const start = element.selectionStart
      const end = element.selectionEnd
      const next = content.slice(0, start) + "  " + content.slice(end)

      setContent(next)
      setSaved(false)

      requestAnimationFrame(() => {
        element.setSelectionRange(start + 2, start + 2)
      })
    }
  }

  async function save() {
    if (saving) return

    setSaving(true)
    setError(null)

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          date,
          category,
          tags,
          slug,
          draft,
          locked,
          font,
          cover,
          content,
          previousSlug: initial?.slug,
        }),
      })

      const data = (await response.json()) as {
        error?: string
        post?: { slug: string }
      }

      if (!response.ok || !data.post) {
        setError(data.error ?? "Could not save this entry.")
        return
      }

      setBaseline(snapshot)
      setSaved(true)
      router.push(`/posts/${data.post.slug}`)
    } catch {
      setError("Network error — is the dev server running?")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!initial || deleting) return

    if (!window.confirm("Delete this entry permanently?")) return

    setDeleting(true)

    try {
      await fetch(`/api/posts/${initial.slug}`, { method: "DELETE" })
      router.push("/")
    } catch {
      setError("Could not delete this entry.")
      setDeleting(false)
    }
  }

  const modes: { value: Mode; label: string; icon: React.ReactNode }[] = [
    { value: "write", label: "Write", icon: <PenLine className="size-3.5" /> },
    { value: "split", label: "Split", icon: <Columns2 className="size-3.5" /> },
    { value: "preview", label: "Preview", icon: <Eye className="size-3.5" /> },
  ]

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <Image
                            src="/iddo.avif"
                            alt=""
                            width={28}
                            height={28}
                            className="rounded-md"
                          />
            </Link>
            <span className="hidden h-4 w-px bg-border sm:block" />
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              {initial ? "Editing entry" : "New entry"}
            </span>
            {dirty ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-muted-foreground" />
                unsaved
              </span>
            ) : saved ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                <Check className="size-3" />
                saved
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center rounded-lg border border-border/60 bg-muted/30 p-0.5">
              {modes.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMode(item.value)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors",
                    mode === item.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.icon}
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              ))}
            </div>

            {initial ? (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={remove}
                disabled={deleting}
                aria-label="Delete entry"
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                {deleting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
              </Button>
            ) : null}

            <Button
              size="sm"
              onClick={save}
              disabled={saving}
              className="gap-1.5 rounded-full px-3.5 font-medium"
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>{saving ? "Saving" : "Save"}</span>
              <kbd className="ml-0.5 hidden rounded border border-black/20 bg-black/10 px-1 text-[9px] font-medium md:inline">
                ⌘S
              </kbd>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6">
        <input
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Untitled entry"
          className="w-full bg-transparent text-3xl font-semibold tracking-[-0.03em] outline-none placeholder:text-muted-foreground/40 sm:text-4xl"
        />
        <input
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)
            setSaved(false)
          }}
          placeholder="One line that makes someone want to read it..."
          className="mt-2.5 w-full bg-transparent text-sm text-muted-foreground outline-none placeholder:text-muted-foreground/40"
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {cover ? (
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 p-2">
              <div className="relative h-16 w-24 overflow-hidden rounded-lg border border-border/60">
                <Image
                  src={cover}
                  alt="Cover preview"
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-muted-foreground">
                  Cover image
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCoverClick}
                    disabled={uploadingCover}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:underline disabled:opacity-50"
                  >
                    {uploadingCover ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3" />
                    )}
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={removeCover}
                    className="text-[11px] text-muted-foreground transition-colors hover:text-destructive"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleCoverClick}
              disabled={uploadingCover}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-border/70 px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-60"
            >
              {uploadingCover ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ImagePlus className="size-3.5" />
              )}
              Add cover image
            </button>
          )}
          <input
            ref={coverInputRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className="hidden"
            onChange={handleCoverChange}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <label className="flex h-9 items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5">
            <Folder className="size-3.5 text-muted-foreground" />
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                setSaved(false)
              }}
              className="bg-transparent text-xs text-foreground outline-none"
            >
              {categories.map((item) => (
                <option key={item} value={item} className="bg-background">
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="flex h-9 items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5">
            <Type className="size-3.5 text-muted-foreground" />
            <select
              value={font}
              onChange={(event) => {
                setFont(event.target.value as PostFont)
                setSaved(false)
              }}
              aria-label="Body font"
              className="bg-transparent text-xs text-foreground outline-none"
            >
              {POST_FONTS.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                  className="bg-background"
                >
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex h-9 items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setSaved(false)
              }}
              className="bg-transparent text-xs text-foreground [color-scheme:light] outline-none dark:[color-scheme:dark]"
            />
          </label>

          <label className="flex h-9 min-w-44 flex-1 items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5">
            <Tag className="size-3.5 text-muted-foreground" />
            <input
              value={tagsText}
              onChange={(event) => {
                setTagsText(event.target.value)
                setSaved(false)
              }}
              placeholder="tags, comma, separated"
              className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground/60"
            />
          </label>

          <label className="flex h-9 items-center gap-1 rounded-lg border border-border/60 bg-card/50 px-2.5">
            <span className="text-[11px] text-muted-foreground">/posts/</span>
            <input
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value)
                setSlugTouched(true)
                setSaved(false)
              }}
              placeholder="slug"
              className="w-28 bg-transparent font-mono text-[11px] outline-none placeholder:text-muted-foreground/60"
            />
          </label>

          <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <input
              type="checkbox"
              checked={draft}
              onChange={(event) => {
                setDraft(event.target.checked)
                setSaved(false)
              }}
              className="size-3.5 accent-foreground"
            />
            Draft
          </label>

          <label
            title="Only you can see this entry"
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <input
              type="checkbox"
              checked={locked}
              onChange={(event) => {
                setLocked(event.target.checked)
                setSaved(false)
              }}
              className="size-3.5 accent-foreground"
            />
            <LockKeyhole className="size-3.5" />
            Locked
          </label>
        </div>

        {error ? (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "mx-auto grid w-full max-w-7xl gap-4 px-4 pt-6 pb-16 sm:px-6",
          mode === "split" ? "lg:grid-cols-2" : "grid-cols-1"
        )}
      >
        {mode !== "preview" ? (
          <div className="flex min-h-[66vh] flex-col overflow-hidden rounded-xl border border-border/60 bg-card/30">
            <div className="flex [scrollbar-width:none] items-center gap-0.5 overflow-x-auto border-b border-border/60 px-2 py-1.5 [&::-webkit-scrollbar]:hidden">
              <FormatButton label="Heading" onClick={() => prefixLine("## ")}>
                <Heading2 className="size-3.5" />
              </FormatButton>
              <FormatButton
                label="Bold (⌘B)"
                onClick={() => wrapSelection("**", "**", "bold text")}
              >
                <Bold className="size-3.5" />
              </FormatButton>
              <FormatButton
                label="Italic (⌘I)"
                onClick={() => wrapSelection("_", "_", "italic text")}
              >
                <Italic className="size-3.5" />
              </FormatButton>
              <span className="mx-1 h-4 w-px bg-border" />
              <FormatButton
                label="Inline code (⌘E)"
                onClick={() => wrapSelection("`", "`", "code")}
              >
                <Code className="size-3.5" />
              </FormatButton>
              <FormatButton
                label="Code block"
                onClick={() =>
                  wrapSelection("\n```ts\n", "\n```\n", "const idea = true")
                }
              >
                <Code2 className="size-3.5" />
              </FormatButton>
              <FormatButton
                label="Link"
                onClick={() => wrapSelection("[", "](https://)", "link text")}
              >
                <Link2 className="size-3.5" />
              </FormatButton>
              <span className="mx-1 h-4 w-px bg-border" />
              <FormatButton
                label="Bullet list"
                onClick={() => prefixLine("- ")}
              >
                <List className="size-3.5" />
              </FormatButton>
              <FormatButton label="Quote" onClick={() => prefixLine("> ")}>
                <Quote className="size-3.5" />
              </FormatButton>
              <FormatButton
                label="Divider"
                onClick={() => wrapSelection("\n\n---\n\n", "", "")}
              >
                <Minus className="size-3.5" />
              </FormatButton>
              <span className="mx-1 h-4 w-px bg-border" />
              <FormatButton
                label={`Add image (${imageCount}/${MAX_IMAGES})`}
                disabled={uploading || imageLimitReached}
                onClick={handleImageClick}
              >
                {uploading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="size-3.5" />
                )}
              </FormatButton>
              <input
                ref={imageInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                className="hidden"
                onChange={handleImageChange}
              />
            </div>

            <textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => {
                setContent(event.target.value)
                setSaved(false)
              }}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              placeholder="Write your MDX here..."
              className="editor-surface flex-1 resize-none bg-transparent px-5 py-4 text-foreground/90 outline-none placeholder:text-muted-foreground/50"
            />

            <div className="flex items-center justify-between border-t border-border/60 px-4 py-2 text-[11px] text-muted-foreground">
              <span>
                {words} words · {minutes} min read ·{" "}
                <span
                  className={
                    imageCount > MAX_IMAGES ? "text-destructive" : undefined
                  }
                >
                  {imageCount}/{MAX_IMAGES} images
                </span>
              </span>
              <span className="hidden sm:inline">Tab indents · ⌘S saves</span>
            </div>
          </div>
        ) : null}

        {mode !== "write" ? (
          <div className="flex min-h-[66vh] flex-col overflow-hidden rounded-xl border border-border/60 bg-background/60">
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <FileText className="size-3.5" />
                Live preview
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    previewError
                      ? "bg-destructive"
                      : compiling
                        ? "animate-pulse bg-muted-foreground"
                        : "bg-foreground"
                  )}
                />
                {previewError ? "error" : compiling ? "compiling" : "MDX"}
              </span>
            </div>

            <div className="flex-1 overflow-auto p-6">
              {cover ? (
                <div className="relative mb-6 aspect-[16/9] overflow-hidden rounded-xl border border-border/60 bg-muted">
                  <Image
                    src={cover}
                    alt={title.trim() || "Cover image"}
                    fill
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="object-cover"
                  />
                </div>
              ) : null}
              {previewError ? (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  <p className="mb-1 flex items-center gap-1.5 font-medium">
                    <AlertCircle className="size-4" />
                    MDX error
                  </p>
                  <pre className="font-mono text-[11px] whitespace-pre-wrap">
                    {previewError}
                  </pre>
                </div>
              ) : (
                <div className="mdx" data-post-font={font}>
                  {previewNode ?? (
                    <p className="text-sm text-muted-foreground">Compiling…</p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className="mx-auto flex w-full max-w-7xl px-4 pb-10 sm:px-6">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-muted-foreground"
          )}
        >
          ← Back to all entries
        </Link>
      </div>
    </div>
  )
}
