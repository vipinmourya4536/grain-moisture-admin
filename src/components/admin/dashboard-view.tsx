'use client'

import { useQuery } from '@tanstack/react-query'
import {
  FileText,
  CheckCircle2,
  PenLine,
  Archive,
  FolderOpen,
  Star,
  Loader2,
  Radio,
  AlertTriangle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDistanceToNow } from 'date-fns'

interface DashboardData {
  stats: {
    total: number
    published: number
    drafts: number
    archived: number
    categories: number
    featured: number
  }
  recentContent: Array<{
    id: string
    title: string
    source: string
    status: string
    grainTarget: string
    conditionTarget: string
    updatedAt: string
    category: { name: string } | null
  }>
}

function statusVariant(status: string) {
  switch (status) {
    case 'PUBLISHED':
      return 'default'
    case 'DRAFT':
      return 'secondary'
    case 'ARCHIVED':
      return 'outline'
    default:
      return 'outline'
  }
}

function grainLabel(grain: string) {
  if (grain === 'all') return 'All'
  return grain.charAt(0).toUpperCase() + grain.slice(1)
}

function conditionLabel(cond: string) {
  switch (cond) {
    case 'all': return 'All'
    case 'safe': return 'Safe'
    case 'warn': return 'Elevated'
    case 'critical': return 'Critical'
    default: return cond
  }
}

const statCards = [
  { key: 'total' as const, label: 'Total Content', icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
  { key: 'published' as const, label: 'Published', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'drafts' as const, label: 'Drafts', icon: PenLine, color: 'text-yellow-600', bg: 'bg-yellow-50' },
  { key: 'archived' as const, label: 'Archived', icon: Archive, color: 'text-stone-500', bg: 'bg-stone-50' },
  { key: 'categories' as const, label: 'Categories', icon: FolderOpen, color: 'text-orange-600', bg: 'bg-orange-50' },
  { key: 'featured' as const, label: 'Featured', icon: Star, color: 'text-violet-600', bg: 'bg-violet-50' },
]

export function DashboardView() {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => fetch('/api/discover/dashboard', { credentials: 'include' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    }),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700">Failed to load dashboard data. Please try again.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-amber-900">Dashboard</h2>
        <p className="text-sm text-amber-700/70 mt-1">Discover content management overview</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.key} className="gap-4 py-5">
              <CardContent className="flex items-center gap-3 px-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${stat.bg}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-900">
                    {data.stats[stat.key]}
                  </p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* PWA Feed Info */}
      <Card className="gap-4">
        <CardHeader className="pb-0">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-amber-600" />
            <CardTitle className="text-lg text-amber-900">PWA Feed Status</CardTitle>
          </div>
          <CardDescription>What the Grain Moisture Monitor PWA receives from the public feed API</CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-sm font-medium text-emerald-800">Published Items</p>
              <p className="text-2xl font-bold text-emerald-900 mt-1">{data.stats.published}</p>
              <p className="text-xs text-emerald-600/70 mt-0.5">Visible in PWA Discover feed</p>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm font-medium text-amber-800">Featured Items</p>
              <p className="text-2xl font-bold text-amber-900 mt-1">{data.stats.featured}</p>
              <p className="text-xs text-amber-600/70 mt-0.5">Shown first in PWA results</p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
              <p className="text-sm font-medium text-stone-800">Non-Published</p>
              <p className="text-2xl font-bold text-stone-900 mt-1">{data.stats.drafts + data.stats.archived}</p>
              <p className="text-xs text-stone-500 mt-0.5">Hidden from PWA</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
            <AlertTriangle className="h-4 w-4 text-blue-600 shrink-0" />
            <p className="text-xs text-blue-700">
              PWA fetches from <code className="bg-blue-100 px-1 py-0.5 rounded font-mono">/api/discover/public/feed?grain=...&amp;condition=...</code> with 5-priority matching. Only published content is visible.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Recent Content Table */}
      <Card className="gap-4">
        <CardHeader className="pb-0">
          <CardTitle className="text-lg text-amber-900">Recent Content</CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          {data.recentContent.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              No content yet. Create your first content item!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-amber-100">
                    <TableHead className="text-amber-800">Title</TableHead>
                    <TableHead className="text-amber-800 hidden sm:table-cell">Source</TableHead>
                    <TableHead className="text-amber-800 hidden md:table-cell">PWA Target</TableHead>
                    <TableHead className="text-amber-800">Status</TableHead>
                    <TableHead className="text-amber-800 hidden lg:table-cell">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentContent.map((item) => (
                    <TableRow key={item.id} className="border-amber-50">
                      <TableCell className="font-medium text-amber-900 max-w-[200px] truncate">
                        {item.title}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground text-sm max-w-[120px] truncate">
                        {item.source || '—'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex gap-1">
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {grainLabel(item.grainTarget)}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {conditionLabel(item.conditionTarget)}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(item.status) as "default" | "secondary" | "outline"}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                        {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
