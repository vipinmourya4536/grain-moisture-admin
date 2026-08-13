import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

async function requireAuth() {
  const session = await getServerSession(authOptions)
  if (!session) return null
  return session
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
}

export async function GET() {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const categories = await db.discoverCategory.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { contents: true } } },
  })

  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { name, description, icon } = body

  if (!name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 })
  }

  const slug = slugify(name)
  const existing = await db.discoverCategory.findUnique({ where: { slug } })
  if (existing) {
    return NextResponse.json({ error: "Category with this name already exists" }, { status: 409 })
  }

  const maxOrder = await db.discoverCategory.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const category = await db.discoverCategory.create({
    data: {
      name: name.trim(),
      slug,
      description: description?.trim() || null,
      icon: icon?.trim() || "circle-dot",
      order: (maxOrder?.order || 0) + 1,
    },
    include: { _count: { select: { contents: true } } },
  })

  return NextResponse.json(category, { status: 201 })
}