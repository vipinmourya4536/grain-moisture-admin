# 🌾 Grain Moisture Monitor — Discover Admin Panel

**Secure content management system for the Grain Moisture Monitor PWA.**

This Admin Panel manages curated YouTube video content that powers the "Discover" section of the [Mochi-grain](https://github.com/vipinmourya4536/Mochi-grain) PWA. Administrators can create, organize, and publish educational content about grain storage, moisture management, and post-harvest best practices.

## ✨ Features

- **🔐 Secure First-Time Setup** — One-time admin account creation with bcrypt encryption (cost factor 12)
- **JWT Sessions** — 24-hour session expiry with secure token-based auth
- **📊 Dashboard** — Real-time statistics, PWA feed status, content overview
- **📝 Content CRUD** — Full create/read/update/delete for video content
- **🏷️ Category Management** — Organize content into grain-related categories
- **🔄 Drag & Drop Ordering** — Reorder content priority with drag-and-drop
- **🎯 PWA Targeting** — Assign content to specific grain types and moisture conditions
- **⭐ Featured Content** — Pin important videos to the top
- **📡 Public API** — Open endpoint for PWA integration with 5-priority matching algorithm
- **🚀 Auto-Seeding** — 20 curated content items + 7 categories created on first setup

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   ESP32 / BT    │────▶│  Mochi-grain PWA     │────▶│  Admin Panel    │
│  (Hardware)     │     │  (Offline-First)     │     │  (This Repo)    │
└─────────────────┘     └──────────────────────┘     └─────────────────┘
                               │                            │
                               │  GET /api/discover/        │
                               │  public/feed               │
                               ▼                            ▼
                        ┌──────────────────────────────────┐
                        │          SQLite Database          │
                        │  (Admins, Content, Categories)   │
                        └──────────────────────────────────┘
```

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 18+

### Installation

```bash
# Clone the repository
git clone https://github.com/vipinmourya4536/grain-moisture-admin.git
cd grain-moisture-admin

# Install dependencies
bun install

# Copy environment file
cp .env.example .env

# Generate a secret (REQUIRED for production)
# On macOS/Linux:
openssl rand -base64 32
# Then paste the output as NEXTAUTH_SECRET in .env

# Initialize database
bun run db:push

# Start development server
bun run dev
```

### First-Time Setup

1. Open `http://localhost:3000` in your browser
2. You'll see the **Initial Setup** page (appears only when no admin exists)
3. Enter your name, email, and a strong password (min 10 chars, upper+lower+number+special)
4. Click **Create Admin Account** — you'll be automatically signed in
5. The system auto-seeds 20 content items and 7 categories

### Subsequent Logins

After first setup, you'll see the standard login page with email/password.

## 📡 PWA Integration

The PWA fetches content from the public API endpoint:

```
GET /api/discover/public/feed?grainType=wheat&condition=critical
```

**Response format (matches PWA `DiscoverVideo` interface):**

```json
{
  "videos": [
    {
      "id": "...",
      "title": "Emergency Grain Drying: Stop Spoilage Fast",
      "source": "UNL Extension",
      "thumbnail": "https://img.youtube.com/vi/.../hqdefault.jpg",
      "url": "https://www.youtube.com/watch?v=...",
      "why": "When grain moisture hits critical levels...",
      "tags": ["drying", "emergency", "spoilage"]
    }
  ],
  "lastUpdated": "2025-01-01T00:00:00.000Z"
}
```

### 5-Priority Matching Algorithm

| Priority | grainTarget | conditionTarget | Description |
|----------|-------------|-----------------|-------------|
| 1 | `all` | exact match | Universal content for this condition |
| 2 | exact grain | exact match | Grain-specific for this condition |
| 3 | `all` | `warn` (if not `safe`) | General elevated moisture content |
| 4 | exact grain | `warn` | Grain-specific elevated moisture |
| 5 | `all` | `safe` | General safe storage content |

## 🛡️ Security

- **Password Hashing**: bcrypt with cost factor 12
- **Session Management**: JWT tokens, 24-hour expiry
- **Auth Protection**: All admin APIs require authentication
- **Public API**: Only the feed endpoint is unauthenticated (read-only)
- **Rate Limiting**: Setup endpoint limited to 5 attempts per 15 minutes
- **One-Time Setup**: Admin account creation only available when no admin exists
- **Input Validation**: Server-side validation on all endpoints

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Database**: Prisma ORM + SQLite
- **Auth**: NextAuth.js v4 (Credentials + JWT)
- **State**: Zustand + TanStack Query
- **Icons**: Lucide React

## 📁 Project Structure

```
├── prisma/
│   └── schema.prisma          # Database models
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/           # NextAuth endpoint
│   │   │   └── discover/
│   │   │       ├── setup/      # First-time admin creation
│   │   │       ├── public/     # PWA feed (no auth)
│   │   │       ├── content/    # Content CRUD
│   │   │       ├── categories/ # Category CRUD
│   │   │       ├── dashboard/  # Stats API
│   │   │       ├── reorder/    # Drag-drop ordering
│   │   │       └── seed/       # Manual re-seed
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx            # Main app (single-page admin)
│   ├── components/
│   │   ├── admin/              # Admin panel components
│   │   └── ui/                 # shadcn/ui components
│   ├── lib/
│   │   ├── auth.ts             # NextAuth config
│   │   ├── db.ts               # Prisma client
│   │   └── utils.ts            # Utility functions
│   ├── hooks/                  # Custom React hooks
│   ├── stores/                 # Zustand stores
│   └── types/                  # TypeScript declarations
├── db/                         # SQLite database (gitignored)
├── .env.example                # Environment template
└── package.json
```

## 📄 License

Private — All rights reserved.
