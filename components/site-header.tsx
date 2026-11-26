import { Link } from "next-view-transitions"
import { PenLine, Sparkles } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { buttonVariants } from "@/components/interior/button"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-5">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-foreground text-background transition-transform group-hover:-rotate-6">
            <Sparkles className="size-4" strokeWidth={2.5} />
          </span>
          <span className="text-[17px] font-semibold tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link
            href="/write"
            className={cn(
              buttonVariants({ size: "sm" }),
              "gap-1.5 rounded-full px-3.5 font-medium"
            )}
          >
            <PenLine className="size-3.5" />
            New stuff
          </Link>
        </div>
      </div>
    </header>
  )
}
