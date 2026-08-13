'use client'

import { useState, useMemo } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Save,
  Loader2,
  GripVertical,
  ImageIcon,
  Tag,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface ContentItem {
  id: string
  title: string
  order: number
  thumbnail: string | null
  category: { id: string; name: string } | null
}

interface CategoryItem {
  id: string
  name: string
  slug: string
  icon: string
  order: number
  _count: { contents: number }
}

function SortableContentItem({ item }: { item: ContentItem }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-lg border bg-white p-3 ${isDragging ? 'opacity-50 shadow-lg border-amber-300' : 'border-amber-100 hover:border-amber-200'}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="touch-none cursor-grab active:cursor-grabbing text-amber-400 hover:text-amber-600"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="h-10 w-10 shrink-0 rounded-lg bg-amber-100 flex items-center justify-center overflow-hidden">
        {item.thumbnail ? (
          <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
        ) : (
          <ImageIcon className="h-4 w-4 text-amber-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-amber-900 truncate text-sm">{item.title}</p>
        <p className="text-xs text-muted-foreground">{item.category?.name || 'Uncategorized'}</p>
      </div>
      <span className="text-xs text-muted-foreground bg-amber-50 px-2 py-1 rounded-full font-medium">
        #{item.order}
      </span>
    </div>
  )
}

function SortableCategoryItem({ item }: { item: CategoryItem }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-lg border bg-white p-3 ${isDragging ? 'opacity-50 shadow-lg border-amber-300' : 'border-amber-100 hover:border-amber-200'}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="touch-none cursor-grab active:cursor-grabbing text-amber-400 hover:text-amber-600"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50">
        <Tag className="h-4 w-4 text-orange-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-amber-900 truncate text-sm">{item.name}</p>
        <p className="text-xs text-muted-foreground">/{item.slug} · {item._count.contents} items</p>
      </div>
      <span className="text-xs text-muted-foreground bg-amber-50 px-2 py-1 rounded-full font-medium">
        #{item.order}
      </span>
    </div>
  )
}

function DragOverlayContent({ item, type }: { item: ContentItem | CategoryItem; type: string }) {
  if (type === 'content') {
    const ci = item as ContentItem
    return (
      <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-white p-3 shadow-xl w-80">
        <div className="h-10 w-10 shrink-0 rounded-lg bg-amber-100 flex items-center justify-center overflow-hidden">
          {ci.thumbnail ? (
            <img src={ci.thumbnail} alt={ci.title} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-4 w-4 text-amber-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-amber-900 truncate text-sm">{ci.title}</p>
          <p className="text-xs text-muted-foreground">{ci.category?.name || 'Uncategorized'}</p>
        </div>
      </div>
    )
  }
  const cat = item as CategoryItem
  return (
    <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-white p-3 shadow-xl w-80">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50">
        <Tag className="h-4 w-4 text-orange-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-amber-900 truncate text-sm">{cat.name}</p>
        <p className="text-xs text-muted-foreground">/{cat.slug}</p>
      </div>
    </div>
  )
}

export function OrderView() {
  const [activeType, setActiveType] = useState<'content' | 'category'>('content')
  const [activeId, setActiveId] = useState<string | null>(null)
  // Track locally reordered IDs; null means use server order
  const [reorderedContentIds, setReorderedContentIds] = useState<string[] | null>(null)
  const [reorderedCategoryIds, setReorderedCategoryIds] = useState<string[] | null>(null)
  const queryClient = useQueryClient()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  )

  const { data: contentData, isLoading: contentLoading } = useQuery<ContentItem[]>({
    queryKey: ['content', 'ordering'],
    queryFn: () =>
      fetch('/api/discover/content?status=PUBLISHED&limit=100', { credentials: 'include' })
        .then((r) => { if (!r.ok) throw new Error('Failed to fetch content'); return r.json() })
        .then((data) => data.items),
  })

  const { data: categoryData, isLoading: categoryLoading } = useQuery<CategoryItem[]>({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/discover/categories', { credentials: 'include' }).then((r) => { if (!r.ok) throw new Error('Failed to fetch categories'); return r.json() }),
  })

  // Derive items from server data + local reorder
  const contentItems = useMemo(() => {
    if (!contentData) return []
    if (reorderedContentIds) {
      return reorderedContentIds
        .map((id) => contentData.find((i) => i.id === id))
        .filter((i): i is ContentItem => !!i)
    }
    return contentData
  }, [contentData, reorderedContentIds])

  const categoryItems = useMemo(() => {
    if (!categoryData) return []
    if (reorderedCategoryIds) {
      return reorderedCategoryIds
        .map((id) => categoryData.find((i) => i.id === id))
        .filter((i): i is CategoryItem => !!i)
    }
    return categoryData
  }, [categoryData, reorderedCategoryIds])

  const items = activeType === 'content' ? contentItems : categoryItems
  const ids = items.map((i) => i.id)
  const activeItem = activeId ? items.find((i) => i.id === activeId) : null

  const saveMutation = useMutation({
    mutationFn: async () => {
      const currentItems = activeType === 'content' ? contentItems : categoryItems
      const reorderItems = currentItems.map((item, index) => ({ id: item.id, order: index + 1 }))

      const res = await fetch('/api/discover/reorder', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: activeType, items: reorderItems }),
      })
      if (!res.ok) throw new Error('Failed to save order')
    },
    onSuccess: () => {
      toast.success('Order saved successfully')
      // Clear local reorder state after save
      if (activeType === 'content') setReorderedContentIds(null)
      else setReorderedCategoryIds(null)
      queryClient.invalidateQueries({ queryKey: ['content'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: () => {
      toast.error('Failed to save order')
    },
  })

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id))
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    if (activeType === 'content') {
      const currentIds = reorderedContentIds || (contentData?.map((i) => i.id) ?? [])
      const oldIndex = currentIds.indexOf(String(active.id))
      const newIndex = currentIds.indexOf(String(over.id))
      setReorderedContentIds(arrayMove(currentIds, oldIndex, newIndex))
    } else {
      const currentIds = reorderedCategoryIds || (categoryData?.map((i) => i.id) ?? [])
      const oldIndex = currentIds.indexOf(String(active.id))
      const newIndex = currentIds.indexOf(String(over.id))
      setReorderedCategoryIds(arrayMove(currentIds, oldIndex, newIndex))
    }
  }

  const isLoading = activeType === 'content' ? contentLoading : categoryLoading

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-amber-900">Ordering</h2>
          <p className="text-sm text-amber-700/70 mt-1">Drag and drop to reorder items</p>
        </div>
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Order
        </Button>
      </div>

      <Tabs value={activeType} onValueChange={(v) => setActiveType(v as 'content' | 'category')}>
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="category">Categories</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="gap-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-amber-900">
            {activeType === 'content' ? 'Published Content Order' : 'Category Order'}
          </CardTitle>
          <CardDescription>
            {items.length} {activeType === 'content' ? 'published item' : 'categor'}
            {items.length !== 1 ? (activeType === 'content' ? 's' : 'ies') : activeType === 'content' ? '' : 'y'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
            </div>
          ) : items.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No items to reorder</p>
          ) : (
            <div className="max-h-[600px] overflow-y-auto space-y-2 pr-1">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                  {activeType === 'content'
                    ? contentItems.map((item) => (
                        <SortableContentItem key={item.id} item={item} />
                      ))
                    : categoryItems.map((item) => (
                        <SortableCategoryItem key={item.id} item={item} />
                      ))}
                </SortableContext>
                <DragOverlay>
                  {activeItem ? (
                    <DragOverlayContent item={activeItem} type={activeType} />
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
