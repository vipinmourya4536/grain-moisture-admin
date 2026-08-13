'use client'

import { useQuery } from '@tanstack/react-query'
import {
  FileText,
  CheckCircle2,
  PenLine,
  Archive,
  FolderOpen,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
    status: string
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

const statCards = [
  { key: 'total' as const, label: 'Total Content', icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
  { key: 'published' as const, label: 'Published', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'drafts' as const, label: 'Drafts', icon: PenLine, color: 'text-yellow-600', bg: 'bg-yellow-50' },
  { key: 'archived' as const, label: 'Archived', icon: Archive, color: 'text-stone-500', bg: 'bg-stone-50' },
  { key: 'categories' as const, label: 'Categories', icon: FolderOpen, color: 'text-orange-600', bg: 'bg-orange-50' },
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
        <p className="text-sm text-amber-700/70 mt-1">Overview of your content management system</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.key} className="gap-4 py-5">
              <CardContent className="flex items-center gap-3 px-5">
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
                    <TableHead className="text-amber-800 hidden sm:table-cell">Category</TableHead>
                    <TableHead className="text-amber-800">Status</TableHead>
                    <TableHead className="text-amber-800 hidden md:table-cell">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentContent.map((item) => (
                    <TableRow key={item.id} className="border-amber-50">
                      <TableCell className="font-medium text-amber-900 max-w-[200px] truncate">
                        {item.title}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">
                        {item.category?.name || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(item.status) as "default" | "secondary" | "outline"}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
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
