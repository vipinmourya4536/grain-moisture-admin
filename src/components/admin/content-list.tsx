'use client'

import { useState, useCallback } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Plus,
  Search,
  Star,
  Pencil,
  Trash2,
  Loader2,
  FileText,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Eye,
  EyeOff,
  Send,
  Archive,
  PlayCircle,
} from 'lucide-react'
import { useAdminStore } from '@/stores/admin-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatDistanceToNow } from 'date-fns'

interface ContentItem {
  id: string
  title: string
  description: string
  source: string
  status: string
  featured: boolean
  order: number
  thumbnail: string | null
  grainTarget: string
  conditionTarget: string
  updatedAt: string
  category: { id: string; name: string } | null
}

interface Category {
  id: string
  name: string
}

interface ContentResponse {
  items: ContentItem[]
  total: number
  page: number
  limit: number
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

function statusColor(status: string) {
  switch (status) {
    case 'PUBLISHED': return 'bg-emerald-100 text-emerald-700'
    case 'DRAFT': return 'bg-yellow-100 text-yellow-700'
    case 'ARCHIVED': return 'bg-stone-100 text-stone-500'
    default: return ''
  }
}

function grainLabel(grain: string) {
  if (grain === 'all') return 'All Grains'
  return grain.charAt(0).toUpperCase() + grain.slice(1)
}

function conditionLabel(cond: string) {
  if (cond === 'all') return 'All Conditions'
  switch (cond) {
    case 'safe': return 'Safe'
    case 'warn': return 'Elevated'
    case 'critical': return 'Critical'
    default: return cond
  }
}

export function ContentList() {
  const { contentFilter, setContentFilter, setView, editContent } = useAdminStore()
  const [page, setPage] = useState(1)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const isMobile = useIsMobile()
  const queryClient = useQueryClient()

  const limit = 20

  const { data, isLoading } = useQuery<ContentResponse>({
    queryKey: ['content', contentFilter, page],
    queryFn: () => {
      const params = new URLSearchParams()
      if (contentFilter.status && contentFilter.status !== 'ALL') params.set('status', contentFilter.status)
      if (contentFilter.categoryId) params.set('categoryId', contentFilter.categoryId)
      if (contentFilter.search) params.set('search', contentFilter.search)
      params.set('page', String(page))
      params.set('limit', String(limit))
      return fetch(`/api/discover/content?${params}`, { credentials: 'include' }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
    },
  })

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/discover/categories', { credentials: 'include' }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/discover/content/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || 'Failed to delete')
      }
    },
    onSuccess: () => {
      toast.success('Content deleted')
      setDeleteId(null)
      queryClient.invalidateQueries({ queryKey: ['content'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const statusChangeMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/discover/content/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || 'Failed to update status')
      }
    },
    onSuccess: () => {
      toast.success('Status updated')
      queryClient.invalidateQueries({ queryKey: ['content'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const totalPages = data ? Math.ceil(data.total / limit) : 1

  const handleSearch = useCallback(
    (value: string) => {
      setContentFilter({ search: value })
      setPage(1)
    },
    [setContentFilter]
  )

  const handleStatusChange = useCallback(
    (value: string) => {
      setContentFilter({ status: value })
      setPage(1)
    },
    [setContentFilter]
  )

  const handleCategoryChange = useCallback(
    (value: string) => {
      setContentFilter({ categoryId: value === 'all' ? null : value })
      setPage(1)
    },
    [setContentFilter]
  )

  function renderMobileCard(item: ContentItem) {
    return (
      <Card key={item.id} className="gap-0 py-0 overflow-hidden">
        <CardContent className="p-0">
          <div className="flex gap-3 p-4">
            <div className="h-20 w-28 shrink-0 rounded-lg bg-amber-100 flex items-center justify-center overflow-hidden relative">
              {item.thumbnail ? (
                <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
              ) : (
                <PlayCircle className="h-6 w-6 text-amber-400" />
              )}
              {item.featured && (
                <div className="absolute top-1 left-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-amber-900 line-clamp-2 text-sm">{item.title}</p>
              {item.source && (
                <p className="text-xs text-muted-foreground mt-0.5">{item.source}</p>
              )}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <Badge variant={statusVariant(item.status) as "default" | "secondary" | "outline"} className="text-[10px] px-1.5 py-0">
                  {item.status}
                </Badge>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {grainLabel(item.grainTarget)}
                </Badge>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {conditionLabel(item.conditionTarget)}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex border-t border-amber-100">
            <Button
              variant="ghost"
              className="flex-1 h-9 rounded-none text-xs cursor-pointer"
              onClick={() => editContent(item.id)}
            >
              <Pencil className="h-3 w-3 mr-1" /> Edit
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex-1 h-9 rounded-none text-xs cursor-pointer">
                  More
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {item.status !== 'PUBLISHED' && (
                  <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'PUBLISHED' })}>
                    <Send className="h-3.5 w-3.5 mr-2" /> Publish
                  </DropdownMenuItem>
                )}
                {item.status !== 'DRAFT' && (
                  <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'DRAFT' })}>
                    <FileText className="h-3.5 w-3.5 mr-2" /> Unpublish
                  </DropdownMenuItem>
                )}
                {item.status !== 'ARCHIVED' && (
                  <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'ARCHIVED' })}>
                    <Archive className="h-3.5 w-3.5 mr-2" /> Archive
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-600 focus:text-red-600"
                  onClick={() => setDeleteId(item.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>
    )
  }

  function renderDesktopTable() {
    return (
      <Card className="gap-0 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-amber-100">
                <TableHead className="w-12"></TableHead>
                <TableHead className="text-amber-800">Title</TableHead>
                <TableHead className="text-amber-800 hidden md:table-cell">Source</TableHead>
                <TableHead className="text-amber-800 hidden lg:table-cell">PWA Target</TableHead>
                <TableHead className="text-amber-800">Status</TableHead>
                <TableHead className="text-amber-800 w-12">★</TableHead>
                <TableHead className="text-amber-800 w-12">#</TableHead>
                <TableHead className="text-amber-800 hidden xl:table-cell">Updated</TableHead>
                <TableHead className="text-amber-800 w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item) => (
                <TableRow key={item.id} className="border-amber-50">
                  <TableCell>
                    <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center overflow-hidden">
                      {item.thumbnail ? (
                        <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
                      ) : (
                        <PlayCircle className="h-4 w-4 text-amber-400" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-amber-900 max-w-[220px]">
                    <p className="truncate">{item.title}</p>
                    {item.category && (
                      <p className="text-xs text-muted-foreground mt-0.5">{item.category.name}</p>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-sm max-w-[120px] truncate">
                    {item.source || '—'}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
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
                  <TableCell>
                    {item.featured && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{item.order}</TableCell>
                  <TableCell className="hidden xl:table-cell text-muted-foreground text-sm">
                    {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => editContent(item.id)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {item.status !== 'PUBLISHED' && (
                            <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'PUBLISHED' })}>
                              <Send className="h-3.5 w-3.5 mr-2" /> Publish
                            </DropdownMenuItem>
                          )}
                          {item.status !== 'DRAFT' && (
                            <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'DRAFT' })}>
                              <EyeOff className="h-3.5 w-3.5 mr-2" /> Unpublish
                            </DropdownMenuItem>
                          )}
                          {item.status !== 'ARCHIVED' && (
                            <DropdownMenuItem onClick={() => statusChangeMutation.mutate({ id: item.id, status: 'ARCHIVED' })}>
                              <Archive className="h-3.5 w-3.5 mr-2" /> Archive
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600 focus:text-red-600"
                            onClick={() => setDeleteId(item.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    )
  }

  function renderContentList() {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        </div>
      )
    }

    if (!data || data.items.length === 0) {
      return (
        <Card className="gap-4 py-12">
          <CardContent className="flex flex-col items-center gap-3">
            <FileText className="h-12 w-12 text-amber-300" />
            <p className="text-muted-foreground">No content found</p>
            <Button
              variant="outline"
              onClick={() => setView('add-content')}
              className="mt-2 cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create your first content
            </Button>
          </CardContent>
        </Card>
      )
    }

    if (isMobile) {
      return <div className="grid gap-3 sm:hidden">{data.items.map(renderMobileCard)}</div>
    }

    return renderDesktopTable()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-amber-900">Content</h2>
          <p className="text-sm text-amber-700/70 mt-1">
            {data ? `${data.total} item${data.total !== 1 ? 's' : ''} found` : 'Loading...'}
          </p>
        </div>
        <Button
          onClick={() => setView('add-content')}
          className="bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Content
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="gap-4 py-4">
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search content..."
              value={contentFilter.search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={contentFilter.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="ARCHIVED">Archived</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={contentFilter.categoryId || 'all'}
            onValueChange={handleCategoryChange}
          >
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Content Display */}
      {renderContentList()}

      {/* Pagination */}
      {data && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => {
              if (totalPages <= 7) return true
              if (p === 1 || p === totalPages) return true
              if (Math.abs(p - page) <= 1) return true
              return false
            })
            .map((p, idx, arr) => {
              const showEllipsis = idx > 0 && p - (arr[idx - 1] as number) > 1
              return (
                <span key={p} className="flex items-center">
                  {showEllipsis && <span className="px-1 text-muted-foreground">...</span>}
                  <Button
                    variant={p === page ? 'default' : 'outline'}
                    size="icon"
                    className={`h-8 w-8 cursor-pointer ${p === page ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </Button>
                </span>
              )
            })}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Content</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this content? This action cannot be undone and will remove it from the PWA feed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 cursor-pointer"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
