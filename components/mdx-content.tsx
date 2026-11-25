import type { MDXComponents } from "mdx/types"

function Callout({
  children,
  type = "info",
}: {
  children: React.ReactNode
  type?: "info" | "tip" | "warning"
}) {
  const styles = {
    info: "border-border bg-muted/40 text-foreground/80",
    tip: "border-border bg-muted/60 text-foreground/80",
    warning: "border-foreground/25 bg-foreground/5 text-foreground/90",
  }

  return (
    <div className={`my-6 rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>
      {children}
    </div>
  )
}

export const mdxComponents: MDXComponents = {
  a: ({ href, children, ...props }) => {
    const isExternal = href?.startsWith("http")

    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noreferrer noopener" : undefined}
        {...props}
      >
        {children}
      </a>
    )
  },
  table: ({ children, ...props }) => (
    <div className="mdx-table-wrap">
      <table {...props}>{children}</table>
    </div>
  ),
  Callout,
}
