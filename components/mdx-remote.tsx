import type { MDXComponents } from "mdx/types"
import { evaluate } from "@mdx-js/mdx"
import * as runtime from "react/jsx-runtime"
import remarkGfm from "remark-gfm"

import { mdxComponents } from "@/components/mdx-content"

type MdxComponent = React.ComponentType<{ components?: MDXComponents }>

export async function Mdx({ source }: { source: string }) {
  let Content: MdxComponent | null = null
  let errorMessage: string | null = null

  try {
    const compiled = await evaluate(source, {
      ...runtime,
      remarkPlugins: [remarkGfm],
    })

    Content = compiled.default as MdxComponent
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : String(error)
  }

  if (!Content) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        <p className="font-medium">This entry could not be rendered.</p>
        <pre className="mt-2 font-mono text-[11px] whitespace-pre-wrap">
          {errorMessage}
        </pre>
      </div>
    )
  }

  return <Content components={mdxComponents} />
}
