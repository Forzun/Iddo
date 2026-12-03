import { redirect } from "next/navigation"

import { getServerSession } from "@/lib/auth-server"
import { ensureUserHandle } from "@/lib/profiles"

export const dynamic = "force-dynamic"

export default async function MyProfilePage() {
  const session = await getServerSession()

  if (!session) {
    redirect("/")
  }

  const handle = await ensureUserHandle(session.user)

  redirect(`/u/${handle}`)
}
