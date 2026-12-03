export const siteConfig = {
  name: "Iddo",
  title: "Iddo — share your thoughts, projects & ideas",
  description:
    "A personal notebook for thoughts, projects, and ideas — share your profile when you're ready.",
  author: "Iddo",
  url: "http://localhost:3000",
  logo: "/iddo.avif",
}

export const categories = ["Writing", "System Design", "Ideas", "Notes"] as const

export type Category = (typeof categories)[number]
