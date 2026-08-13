import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

interface ContentWithPriority {
  id: string
  title: string
  source: string
  description: string
  thumbnail: string | null
  youtubeUrl: string | null
  youtubeId: string | null
  tags: string
  featured: boolean
  order: number
  grainTarget: string
  conditionTarget: string
  publishedAt: Date | null
  updatedAt: Date
  _priority: number
}

function computePriority(
  grainTarget: string,
  conditionTarget: string,
  grain: string,
  condition: string
): number {
  // Priority 1: grainTarget matches grain AND conditionTarget matches condition
  if (grainTarget === grain && conditionTarget === condition) return 1

  // Priority 2: grainTarget='all' AND conditionTarget matches condition
  if (grainTarget === "all" && conditionTarget === condition) return 2

  // Priority 3: grainTarget matches grain AND conditionTarget='all'
  if (grainTarget === grain && conditionTarget === "all") return 3

  // Priority 4: grainTarget='all' AND conditionTarget='all'
  if (grainTarget === "all" && conditionTarget === "all") return 4

  // Priority 5: grainTarget is a different specific grain AND conditionTarget matches condition
  if (grainTarget !== "all" && grainTarget !== grain && conditionTarget === condition) return 5

  // No match — lowest priority
  return 99
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const grain = searchParams.get("grain") || "all"
  const condition = searchParams.get("condition") || "safe"

  // Fetch all published content
  const allContent = await db.discoverContent.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { order: "asc" },
  })

  // Compute max updatedAt for lastUpdated timestamp
  const lastUpdated = allContent.reduce(
    (max, c) => (c.updatedAt > max ? c.updatedAt : max),
    new Date(0)
  )

  // Compute priority for each content item and filter to only relevant matches
  const withPriority: ContentWithPriority[] = allContent
    .map((item) => ({
      ...item,
      _priority: computePriority(item.grainTarget, item.conditionTarget, grain, condition),
    }))
    .filter((item) => item._priority <= 5)

  // Sort by: priority asc, featured desc, order asc, publishedAt desc
  withPriority.sort((a, b) => {
    // Priority (lower is better)
    if (a._priority !== b._priority) return a._priority - b._priority
    // Featured first
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    // Order asc
    if (a.order !== b.order) return a.order - b.order
    // PublishedAt desc
    const aDate = a.publishedAt?.getTime() || 0
    const bDate = b.publishedAt?.getTime() || 0
    return bDate - aDate
  })

  // Deduplicate by id
  const seen = new Set<string>()
  const deduplicated = withPriority.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })

  // Limit to 10 results
  const limited = deduplicated.slice(0, 10)

  // Map to DiscoverVideo format
  const videos = limited.map((item) => ({
    id: item.id,
    title: item.title,
    source: item.source,
    thumbnail:
      item.youtubeId
        ? `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`
        : item.thumbnail || "",
    url: item.youtubeUrl || "",
    why: item.description,
    tags: item.tags
      ? item.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [],
  }))

  return NextResponse.json({
    videos,
    lastUpdated: lastUpdated.toISOString(),
  })
}
