import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

async function requireAuth() {
  const session = await getServerSession(authOptions)
  if (!session) return null
  return session
}

function extractYoutubeId(url: string | null | undefined): string | null {
  if (!url) return null
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1]
  }
  return null
}

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get("status")
  const categoryId = searchParams.get("categoryId")
  const featured = searchParams.get("featured")
  const search = searchParams.get("search")
  const page = parseInt(searchParams.get("page") || "1")
  const limit = parseInt(searchParams.get("limit") || "20")

  const grainTarget = searchParams.get("grainTarget")
  const conditionTarget = searchParams.get("conditionTarget")

  const where: Record<string, unknown> = {}
  if (status && status !== "ALL") where.status = status
  if (categoryId) where.categoryId = categoryId
  if (featured === "true") where.featured = true
  if (grainTarget) where.grainTarget = grainTarget
  if (conditionTarget) where.conditionTarget = conditionTarget
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
      { tags: { contains: search } },
    ]
  }

  const [items, total] = await Promise.all([
    db.discoverContent.findMany({
      where,
      include: { category: true },
      orderBy: { order: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.discoverContent.count({ where }),
  ])

  return NextResponse.json({ items, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { title, description, youtubeUrl, categoryId, tags, language, featured, status, thumbnail, source, grainTarget, conditionTarget } = body

  if (!title?.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 })
  }

  const youtubeId = extractYoutubeId(youtubeUrl)
  const finalThumbnail = thumbnail || (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null)

  const maxOrder = await db.discoverContent.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const item = await db.discoverContent.create({
    data: {
      title: title.trim(),
      description: description?.trim() || "",
      source: source?.trim() || "",
      youtubeUrl: youtubeUrl?.trim() || null,
      youtubeId,
      thumbnail: finalThumbnail,
      categoryId: categoryId || null,
      tags: tags?.trim() || "",
      language: language || "en",
      featured: featured === true,
      status: status || "DRAFT",
      grainTarget: grainTarget || "all",
      conditionTarget: conditionTarget || "all",
      order: (maxOrder?.order || 0) + 1,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
    },
    include: { category: true },
  })

  return NextResponse.json(item, { status: 201 })
}