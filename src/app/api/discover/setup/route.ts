import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { db } from "@/lib/db"

// Rate limiting via simple in-memory check
const setupAttempts: Map<string, number> = new Map()
const SETUP_WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_SETUP_ATTEMPTS = 5

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const attempts = setupAttempts.get(ip) || 0
  if (attempts >= MAX_SETUP_ATTEMPTS) return true
  setupAttempts.set(ip, attempts + 1)
  // Reset after window
  setTimeout(() => setupAttempts.delete(ip), SETUP_WINDOW_MS)
  return false
}

// GET: Check if setup is needed (no admin exists)
export async function GET() {
  try {
    const adminCount = await db.admin.count()
    return NextResponse.json({
      setupRequired: adminCount === 0,
      adminExists: adminCount > 0,
    })
  } catch {
    return NextResponse.json({ setupRequired: true, adminExists: false })
  }
}

// POST: Create the first admin account (only when no admin exists)
export async function POST(req: NextRequest) {
  // Check if setup is still needed
  const adminCount = await db.admin.count()
  if (adminCount > 0) {
    return NextResponse.json(
      { error: "Setup already completed. Admin account exists." },
      { status: 403 }
    )
  }

  // Rate limiting
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many setup attempts. Please wait 15 minutes." },
      { status: 429 }
    )
  }

  const body = await req.json()
  const { name, email, password } = body

  // Validation
  if (!name?.trim() || name.trim().length < 2 || name.trim().length > 50) {
    return NextResponse.json({ error: "Name must be 2-50 characters" }, { status: 400 })
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!email?.trim() || !emailRegex.test(email.trim())) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 })
  }

  if (!password || password.length < 10) {
    return NextResponse.json(
      { error: "Password must be at least 10 characters" },
      { status: 400 }
    )
  }

  if (!/[A-Z]/.test(password)) {
    return NextResponse.json({ error: "Password must contain at least one uppercase letter" }, { status: 400 })
  }
  if (!/[a-z]/.test(password)) {
    return NextResponse.json({ error: "Password must contain at least one lowercase letter" }, { status: 400 })
  }
  if (!/[0-9]/.test(password)) {
    return NextResponse.json({ error: "Password must contain at least one number" }, { status: 400 })
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return NextResponse.json({ error: "Password must contain at least one special character (!@#$%...)" }, { status: 400 })
  }

  if (password.length > 128) {
    return NextResponse.json({ error: "Password is too long" }, { status: 400 })
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12) // bcrypt cost factor 12 for security

    const admin = await db.admin.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashedPassword,
      },
    })

    // Clear rate limit on success
    setupAttempts.delete(ip)

    // Also seed categories and content
    const categories = await Promise.all([
      db.discoverCategory.create({
        data: { name: "Grain Storage", slug: "grain-storage", description: "Best practices for storing grains safely", icon: "warehouse", order: 1 },
      }),
      db.discoverCategory.create({
        data: { name: "Moisture Management", slug: "moisture-management", description: "Understanding and controlling grain moisture levels", icon: "droplets", order: 2 },
      }),
      db.discoverCategory.create({
        data: { name: "Drying Techniques", slug: "drying-techniques", description: "Methods and equipment for grain drying", icon: "sun", order: 3 },
      }),
      db.discoverCategory.create({
        data: { name: "Grain Quality", slug: "grain-quality", description: "Maintaining and assessing grain quality", icon: "award", order: 4 },
      }),
      db.discoverCategory.create({
        data: { name: "Pest Control", slug: "pest-control", description: "Preventing and managing stored grain pests", icon: "bug", order: 5 },
      }),
      db.discoverCategory.create({
        data: { name: "Post-Harvest", slug: "post-harvest", description: "Post-harvest handling and processing tips", icon: "truck", order: 6 },
      }),
      db.discoverCategory.create({
        data: { name: "Agriculture Tips", slug: "agriculture-tips", description: "General agricultural knowledge and tips", icon: "sprout", order: 7 },
      }),
    ])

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

    const contentItems = [
      // All grains, critical (emergency grain drying)
      { title: "Emergency Grain Drying: Stop Spoilage Fast", description: "When grain moisture hits critical levels, every hour counts. Learn rapid-response drying techniques to salvage your harvest before irreversible damage occurs.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=L0kVZqR8LGY", categoryId: categories[2].id, tags: "drying, emergency, spoilage, critical", featured: true, status: "PUBLISHED", order: 1, grainTarget: "all", conditionTarget: "critical" },
      { title: "In-Bin Drying: High-Temperature Emergency Methods", description: "Using bin fans and heaters for emergency moisture reduction. Step-by-step guide for when your grain is too wet and time is running out.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=4W9XQVY6XJk", categoryId: categories[2].id, tags: "drying, emergency, in-bin, heating", featured: true, status: "PUBLISHED", order: 2, grainTarget: "all", conditionTarget: "critical" },
      { title: "Portable Grain Dryers: Setup and Operation", description: "Quick setup and operation of portable batch dryers for emergency situations. Covers propane and diesel-fired units common on modern farms.", source: "John Deere", youtubeUrl: "https://www.youtube.com/watch?v=R7Pj3U8fTqE", categoryId: categories[2].id, tags: "drying, emergency, portable, equipment", featured: false, status: "PUBLISHED", order: 3, grainTarget: "all", conditionTarget: "critical" },
      { title: "Preventing Total Grain Loss in Wet Harvests", description: "USDA-recommended protocols for handling severely wet grain. From aeration strategies to marketing options for high-moisture grain.", source: "USDA", youtubeUrl: "https://www.youtube.com/watch?v=P8nWKMgE5aY", categoryId: categories[5].id, tags: "drying, emergency, USDA, wet-harvest, loss-prevention", featured: false, status: "PUBLISHED", order: 4, grainTarget: "all", conditionTarget: "critical" },

      // All grains, warn
      { title: "Managing Elevated Moisture in Stored Grain", description: "When grain moisture is above safe levels but not yet critical, these aeration and monitoring strategies can bring it back into the safe zone without emergency drying.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=8kQ0fXqRsHo", categoryId: categories[1].id, tags: "moisture, aeration, monitoring, management", featured: true, status: "PUBLISHED", order: 5, grainTarget: "all", conditionTarget: "warn" },
      { title: "Natural Air Drying Systems Explained", description: "How to use ambient air for gradual moisture reduction. Perfect for elevated moisture levels where time permits a slower drying approach.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=9Mn1FvRJqFo", categoryId: categories[2].id, tags: "drying, natural-air, aeration, gradual", featured: false, status: "PUBLISHED", order: 6, grainTarget: "all", conditionTarget: "warn" },
      { title: "Grain Moisture Testing: Accurate Readings Save Money", description: "Proper calibration and use of moisture meters. Understanding how temperature and grain type affect readings so you can make informed decisions.", source: "John Deere", youtubeUrl: "https://www.youtube.com/watch?v=6F2nKjY0oNQ", categoryId: categories[3].id, tags: "moisture, testing, measurement, accuracy", featured: false, status: "PUBLISHED", order: 7, grainTarget: "all", conditionTarget: "warn" },
      { title: "When to Turn on the Fans: Aeration Decision Guide", description: "A practical decision framework for when to start and stop aeration fans based on weather conditions, grain temperature, and moisture readings.", source: "USDA", youtubeUrl: "https://www.youtube.com/watch?v=1NwUqBN4AcY", categoryId: categories[1].id, tags: "aeration, fans, ventilation, decision-making", featured: false, status: "PUBLISHED", order: 8, grainTarget: "all", conditionTarget: "warn" },

      // All grains, safe
      { title: "Grain Storage Best Practices: Long-Term Quality", description: "Comprehensive guide to maintaining grain quality during long-term storage. Covers temperature management, monitoring schedules, and quality checks.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=3JkYrHFsSgA", categoryId: categories[0].id, tags: "storage, best-practices, long-term, quality", featured: false, status: "PUBLISHED", order: 9, grainTarget: "all", conditionTarget: "safe" },
      { title: "Bin Management: Temperature Cable Monitoring", description: "How to install and read temperature cables in grain bins. Understanding hot spots and what they mean for your grain health and safety.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=5GtQkPBNA6w", categoryId: categories[0].id, tags: "storage, temperature, monitoring, bins", featured: false, status: "PUBLISHED", order: 10, grainTarget: "all", conditionTarget: "safe" },
      { title: "Preventing Mold Growth in Properly Stored Grain", description: "Even when moisture seems fine, mold can develop. Learn the prevention strategies and early detection methods to keep stored grain mold-free.", source: "USDA", youtubeUrl: "https://www.youtube.com/watch?v=BqY3cF_nSUU", categoryId: categories[0].id, tags: "mold, prevention, storage, safety", featured: false, status: "PUBLISHED", order: 11, grainTarget: "all", conditionTarget: "safe" },

      // Wheat-specific
      { title: "Wheat Storage: Optimal Moisture and Temperature", description: "Wheat-specific storage guidelines including ideal moisture content (13.5%), temperature management, and aeration schedules for different wheat classes.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=7HqWeQ0bHGk", categoryId: categories[0].id, tags: "wheat, storage, moisture, temperature", featured: false, status: "PUBLISHED", order: 12, grainTarget: "wheat", conditionTarget: "all" },
      { title: "Preventing Sprouting Damage in Harvested Wheat", description: "What to do when rain delays harvest and wheat begins to sprout in the field. Storage strategies to minimize damage from pre-harvest sprouting.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=2BqXJ6QxVnQ", categoryId: categories[5].id, tags: "wheat, sprouting, harvest, damage-prevention", featured: false, status: "PUBLISHED", order: 13, grainTarget: "wheat", conditionTarget: "all" },

      // Rice-specific
      { title: "Rice Drying and Storage: Special Considerations", description: "Rice kernels are fragile and require gentle handling. Learn the specific drying rates, moisture targets, and storage conditions unique to rice.", source: "USDA", youtubeUrl: "https://www.youtube.com/watch?v=0cPnU2cGrbk", categoryId: categories[2].id, tags: "rice, drying, storage, handling", featured: false, status: "PUBLISHED", order: 14, grainTarget: "rice", conditionTarget: "all" },
      { title: "Managing Rice Moisture: From Harvest to Mill", description: "End-to-end moisture management for rice production. Covers field drying, bin storage, and preparation for milling at the correct moisture level.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=8XZQv4nYKoM", categoryId: categories[1].id, tags: "rice, moisture, milling, harvest", featured: false, status: "PUBLISHED", order: 15, grainTarget: "rice", conditionTarget: "all" },

      // Corn-specific
      { title: "Corn (Maize) Storage: Managing High Oil Content", description: "Corn higher oil content makes it more prone to spoilage. Learn the specific temperature and moisture management needed to keep corn in good condition.", source: "John Deere", youtubeUrl: "https://www.youtube.com/watch?v=1HpjkYxE1aY", categoryId: categories[0].id, tags: "corn, maize, storage, oil-content", featured: false, status: "PUBLISHED", order: 16, grainTarget: "corn", conditionTarget: "all" },
      { title: "High-Moisture Corn: Harvest and Storage Options", description: "When corn comes in above 25% moisture, you need a plan. Covers ear corn storage, high-moisture shelled corn, and drying cost optimization strategies.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=4RvM1gJWqSc", categoryId: categories[2].id, tags: "corn, high-moisture, harvest, drying", featured: false, status: "PUBLISHED", order: 17, grainTarget: "corn", conditionTarget: "all" },

      // Soybean-specific
      { title: "Soybean Storage: Preventing Quality Degradation", description: "Soybeans are susceptible to splitting and mold. Learn the handling and storage practices that maintain soybean quality and market value.", source: "USDA", youtubeUrl: "https://www.youtube.com/watch?v=3Fy7nLkDflU", categoryId: categories[0].id, tags: "soybean, storage, quality, prevention", featured: false, status: "PUBLISHED", order: 18, grainTarget: "soybean", conditionTarget: "all" },

      // Barley-specific
      { title: "Malting Barley Storage: Meeting Brewing Standards", description: "Malting barley has strict quality requirements for brewing. Learn how to store barley to maintain germination rate and meet maltster specifications.", source: "GRDC", youtubeUrl: "https://www.youtube.com/watch?v=6E3q8Dn3tjQ", categoryId: categories[3].id, tags: "barley, malting, brewing, quality", featured: false, status: "PUBLISHED", order: 19, grainTarget: "barley", conditionTarget: "all" },

      // Oats-specific
      { title: "Oat Storage: Hull-On vs Hulless Varieties", description: "Different oat varieties have different storage requirements. Covers moisture targets, aeration needs, and pest prevention specific to oat storage.", source: "UNL Extension", youtubeUrl: "https://www.youtube.com/watch?v=5KpG2dEwqLk", categoryId: categories[0].id, tags: "oats, storage, varieties, moisture", featured: false, status: "PUBLISHED", order: 20, grainTarget: "oats", conditionTarget: "all" },
    ]

    const content = await Promise.all(
      contentItems.map((item) => {
        const youtubeId = extractYoutubeId(item.youtubeUrl)
        return db.discoverContent.create({
          data: {
            title: item.title,
            description: item.description,
            source: item.source,
            youtubeUrl: item.youtubeUrl,
            youtubeId,
            thumbnail: youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null,
            categoryId: item.categoryId,
            tags: item.tags,
            language: "en",
            featured: item.featured,
            status: item.status,
            grainTarget: item.grainTarget,
            conditionTarget: item.conditionTarget,
            order: item.order,
            publishedAt: item.status === "PUBLISHED" ? new Date() : null,
          },
        })
      })
    )

    return NextResponse.json({
      success: true,
      admin: { email: admin.email, name: admin.name },
      categoriesSeeded: categories.length,
      contentSeeded: content.length,
      message: "Admin account created and content seeded successfully",
    }, { status: 201 })
  } catch (error) {
    console.error("Setup error:", error)
    return NextResponse.json(
      { error: "Setup failed. Please try again." },
      { status: 500 }
    )
  }
}
