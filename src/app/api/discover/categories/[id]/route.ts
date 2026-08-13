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

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const category = await db.discoverCategory.findUnique({
    where: { id },
    include: { _count: { select: { contents: true } } },
  })

  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(category)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { name, description, icon, active } = body

  const existing = await db.discoverCategory.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const slug = name ? slugify(name) : existing.slug
  if (name && slug !== existing.slug) {
    const slugExists = await db.discoverCategory.findFirst({ where: { slug, NOT: { id } } })
    if (slugExists) {
      return NextResponse.json({ error: "Category with this name already exists" }, { status: 409 })
    }
  }

  const category = await db.discoverCategory.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      slug,
      ...(description !== undefined && { description: description?.trim() || null }),
      ...(icon !== undefined && { icon: icon?.trim() || "circle-dot" }),
      ...(active !== undefined && { active }),
    },
    include: { _count: { select: { contents: true } } },
  })

  return NextResponse.json(category)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const existing = await db.discoverCategory.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const contentCount = await db.discoverContent.count({ where: { categoryId: id } })
  if (contentCount > 0) {
    return NextResponse.json(
      { error: `Cannot delete category with ${contentCount} content items. Reassign or delete them first.` },
      { status: 409 }
    )
  }

  await db.discoverCategory.delete({ where: { id } })
  return NextResponse.json({ success: true })
}