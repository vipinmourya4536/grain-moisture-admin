import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { db } from "@/lib/db"

export async function POST() {
  const existingAdmin = await db.admin.findFirst()
  if (existingAdmin) {
    return NextResponse.json({ error: "Admin already exists" }, { status: 400 })
  }

  const hashedPassword = await bcrypt.hash("admin123", 10)

  const admin = await db.admin.create({
    data: {
      email: "admin@grainmoisture.com",
      password: hashedPassword,
      name: "Grain Admin",
    },
  })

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

  const contentItems = [
    {
      title: "How to Properly Store Wheat Before Storage",
      description: "A practical guide explaining how moisture affects stored wheat and the critical thresholds every farmer should know to prevent spoilage and maintain grain quality.",
      youtubeUrl: "https://www.youtube.com/watch?v=example1",
      categoryId: categories[0].id,
      tags: "wheat, storage, moisture, beginner",
      featured: true,
      status: "PUBLISHED",
      order: 1,
    },
    {
      title: "Understanding Grain Moisture Content",
      description: "Learn why moisture content is the single most important factor in grain storage. This video explains the science behind moisture measurement and why it matters for every grain type.",
      youtubeUrl: "https://www.youtube.com/watch?v=example2",
      categoryId: categories[1].id,
      tags: "moisture, measurement, science, education",
      featured: true,
      status: "PUBLISHED",
      order: 2,
    },
    {
      title: "Solar Drying Techniques for Rice",
      description: "Traditional and modern solar drying methods for rice. Learn how to use natural sunlight effectively to reduce moisture to safe storage levels without expensive equipment.",
      youtubeUrl: "https://www.youtube.com/watch?v=example3",
      categoryId: categories[2].id,
      tags: "rice, drying, solar, traditional",
      featured: false,
      status: "PUBLISHED",
      order: 3,
    },
    {
      title: "Preventing Mold and Fungal Growth in Stored Grains",
      description: "Fungal contamination is one of the biggest threats to stored grains. Learn the early warning signs and prevention strategies to keep your grain safe and marketable.",
      youtubeUrl: "https://www.youtube.com/watch?v=example4",
      categoryId: categories[1].id,
      tags: "mold, fungus, prevention, safety",
      featured: false,
      status: "PUBLISHED",
      order: 4,
    },
    {
      title: "Maize Storage Best Practices",
      description: "Comprehensive guide to storing maize including optimal moisture levels, temperature control, ventilation techniques, and common pitfalls to avoid.",
      youtubeUrl: "https://www.youtube.com/watch?v=example5",
      categoryId: categories[0].id,
      tags: "maize, corn, storage, best-practices",
      featured: false,
      status: "PUBLISHED",
      order: 5,
    },
    {
      title: "Identifying Common Stored Grain Pests",
      description: "Visual guide to the most common pests that attack stored grains including weevils, beetles, and moths. Learn to identify them early before they cause significant damage.",
      youtubeUrl: "https://www.youtube.com/watch?v=example6",
      categoryId: categories[4].id,
      tags: "pests, weevils, beetles, identification",
      featured: false,
      status: "DRAFT",
      order: 6,
    },
    {
      title: "Post-Harvest Loss Reduction Strategies",
      description: "Up to 30% of grains can be lost between harvest and consumption. This video covers practical strategies to minimize post-harvest losses at every stage of the supply chain.",
      youtubeUrl: "https://www.youtube.com/watch?v=example7",
      categoryId: categories[5].id,
      tags: "post-harvest, losses, reduction, efficiency",
      featured: false,
      status: "DRAFT",
      order: 7,
    },
    {
      title: "Grain Quality Assessment Methods",
      description: "Learn the professional methods for assessing grain quality including visual inspection, moisture testing, germination tests, and laboratory analysis techniques.",
      youtubeUrl: "https://www.youtube.com/watch?v=example8",
      categoryId: categories[3].id,
      tags: "quality, assessment, testing, professional",
      featured: false,
      status: "DRAFT",
      order: 8,
    },
  ]

  const content = await Promise.all(
    contentItems.map((item) =>
      db.discoverContent.create({
        data: {
          ...item,
          youtubeId: "example",
          thumbnail: `https://img.youtube.com/vi/example/hqdefault.jpg`,
          language: "en",
          publishedAt: item.status === "PUBLISHED" ? new Date() : null,
        },
      })
    )
  )

  return NextResponse.json({
    admin: { email: admin.email, name: admin.name },
    categoriesCreated: categories.length,
    contentCreated: content.length,
    message: "Seed data created successfully",
  })
}