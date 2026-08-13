import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [total, published, drafts, archived, categories, recentContent, featuredCount] =
    await Promise.all([
      db.discoverContent.count(),
      db.discoverContent.count({ where: { status: "PUBLISHED" } }),
      db.discoverContent.count({ where: { status: "DRAFT" } }),
      db.discoverContent.count({ where: { status: "ARCHIVED" } }),
      db.discoverCategory.count({ where: { active: true } }),
      db.discoverContent.findMany({
        take: 5,
        orderBy: { updatedAt: "desc" },
        include: { category: { select: { name: true } } },
      }),
      db.discoverContent.count({ where: { featured: true, status: "PUBLISHED" } }),
    ])

  return NextResponse.json({
    stats: { total, published, drafts, archived, categories, featured: featuredCount },
    recentContent,
  })
}
