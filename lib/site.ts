export const siteConfig = {
  name: "Iddo",
  title: "Iddo — notes, systems & ideas",
  description:
    "A personal notebook for blogs, system design breakdowns and half-baked ideas.",
  author: "Iddo",
  url: "http://localhost:3000",
}

export const categories = ["Writing", "System Design", "Ideas", "Notes"] as const

export type Category = (typeof categories)[number]
