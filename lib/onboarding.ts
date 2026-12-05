import { prisma } from "@/lib/prisma"
import { ensureUserHandle } from "@/lib/profiles"
import { siteConfig } from "@/lib/site"

const WELCOME_CONTENT = `# Welcome to Iddo

Iddo is a personal notebook for thoughts, projects, and ideas.

This is your first entry. Edit it, delete it, or use it as a starting point.

## The basics

- **Write** — choose **New stuff** to open the editor.
- **Publish** — leave **Draft** off when you want other people to see an entry.
- **Lock** — mark an entry **Locked** to keep it private while you work.
- **Share** — open your profile from the avatar menu and copy the link. Anyone with it can see your published entries.
- **Own it** — only you can edit or delete your entries.

## Start with something small

Write down what you are working on, what you are learning, or an idea you cannot stop thinking about. There is no algorithm here — just your notebook.

When you are ready, delete this guide and write your own first entry.
`

export async function initializeUserWorkspace(user: {
  id: string
  name: string
  email: string
}) {
  const handle = await ensureUserHandle(user)

  await prisma.post.updateMany({
    where: { authorId: null },
    data: { authorId: user.id },
  })

  await prisma.post.upsert({
    where: { slug: `welcome-${handle}` },
    update: {},
    create: {
      slug: `welcome-${handle}`,
      title: "How to start on Iddo",
      description:
        "A short guide to writing, publishing, and sharing your notebook.",
      content: WELCOME_CONTENT.trim(),
      date: new Date(),
      category: "Getting started",
      tags: ["iddo", "guide"],
      draft: false,
      welcome: true,
      font: "sans",
      cover: siteConfig.logo,
      readingTime: 2,
      authorId: user.id,
    },
  })

  return handle
}
