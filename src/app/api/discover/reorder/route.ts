import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

async function requireAuth() {
  const session = await getServerSession(authOptions)
  if (!session) return null
  return session
}

export async function PUT(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { type, items } = body

  if (!type || !Array.isArray(items)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  if (type === "content") {
    await Promise.all(
      items.map((item: { id: string; order: number }) =>
        db.discoverContent.update({
          where: { id: item.id },
          data: { order: item.order },
        })
      )
    )
  } else if (type === "category") {
    await Promise.all(
      items.map((item: { id: string; order: number }) =>
        db.discoverCategory.update({
          where: { id: item.id },
          data: { order: item.order },
        })
      )
    )
  }

  return NextResponse.json({ success: true })
}