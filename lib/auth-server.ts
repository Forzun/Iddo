import { headers } from "next/headers"

import { auth } from "@/lib/auth"

export function getRequestSession(request: Request) {
  return auth.api.getSession({ headers: request.headers })
}

export async function getServerSession() {
  return auth.api.getSession({ headers: await headers() })
}
