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

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const item = await db.discoverContent.findUnique({
    where: { id },
    include: { category: true },
  })

  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(item)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { title, description, youtubeUrl, categoryId, tags, language, featured, status, thumbnail, source, grainTarget, conditionTarget } = body

  const existing = await db.discoverContent.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const youtubeId = extractYoutubeId(youtubeUrl)
  const finalThumbnail = thumbnail || (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null)
  const wasPublished = existing.status === "PUBLISHED"
  const willBePublished = status === "PUBLISHED"

  const item = await db.discoverContent.update({
    where: { id },
    data: {
      ...(title !== undefined && { title: title.trim() }),
      ...(description !== undefined && { description: description?.trim() || "" }),
      ...(source !== undefined && { source: source?.trim() || "" }),
      ...(youtubeUrl !== undefined && { youtubeUrl: youtubeUrl?.trim() || null }),
      youtubeId: youtubeId !== null ? youtubeId : existing.youtubeId,
      ...(thumbnail !== undefined && { thumbnail: finalThumbnail }),
      ...(categoryId !== undefined && { categoryId: categoryId || null }),
      ...(tags !== undefined && { tags: tags?.trim() || "" }),
      ...(language !== undefined && { language: language || "en" }),
      ...(featured !== undefined && { featured: featured === true }),
      ...(status !== undefined && { status: status || "DRAFT" }),
      ...(grainTarget !== undefined && { grainTarget: grainTarget || "all" }),
      ...(conditionTarget !== undefined && { conditionTarget: conditionTarget || "all" }),
      publishedAt: !wasPublished && willBePublished ? new Date() : existing.publishedAt,
    },
    include: { category: true },
  })

  return NextResponse.json(item)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const existing = await db.discoverContent.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await db.discoverContent.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
