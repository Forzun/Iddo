import Image from "next/image"
import NextLink from "next/link"
import { Link } from "next-view-transitions"
import { PenLine } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { AuthButton } from "@/components/auth-button"
import { buttonVariants } from "@/components/interior/button"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-5">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid size-7 place-items-center overflow-hidden rounded-lg bg-foreground text-background transition-transform group-hover:-rotate-6">
            <Image
              src="/iddo.avif"
              alt=""
              width={28}
              height={28}
              className="rounded-md"
            />
          </span>
          <span className="text-[17px] font-semibold tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <AuthButton />
          <ThemeToggle />
          <NextLink
            href="/write"
            className={cn(
              buttonVariants({ size: "sm" }),
              "gap-1.5 rounded-full px-3.5 font-medium"
            )}
          >
            <PenLine className="size-3.5" />
            New stuff
          </NextLink>
        </div>
      </div>
    </header>
  )
}
