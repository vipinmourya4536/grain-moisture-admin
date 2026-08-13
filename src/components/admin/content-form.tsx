'use client'

import { useEffect, useMemo } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, Eye, Youtube } from 'lucide-react'
import { useAdminStore } from '@/stores/admin-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const GRAIN_TYPES = ['all', 'wheat', 'rice', 'corn', 'barley', 'soybean', 'sorghum', 'oats', 'millet', 'other'] as const
const CONDITION_TYPES = ['all', 'safe', 'warn', 'critical'] as const

const contentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().default(''),
  source: z.string().optional().default(''),
  youtubeUrl: z.string().optional().default(''),
  categoryId: z.string().optional().default(''),
  tags: z.string().optional().default(''),
  language: z.string().optional().default('en'),
  featured: z.boolean().optional().default(false),
  status: z.string().optional().default('DRAFT'),
  order: z.coerce.number().int().min(0).optional().default(0),
  thumbnail: z.string().optional().default(''),
  grainTarget: z.string().optional().default('all'),
  conditionTarget: z.string().optional().default('all'),
})

type ContentFormValues = z.infer<typeof contentSchema>

interface Category {
  id: string
  name: string
}

interface ContentItem {
  id: string
  title: string
  description: string
  source: string
  youtubeUrl: string | null
  categoryId: string | null
  tags: string
  language: string
  featured: boolean
  status: string
  order: number
  thumbnail: string | null
  grainTarget: string
  conditionTarget: string
  category: { id: string; name: string } | null
}

function extractYoutubeId(url: string): string | null {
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

export function ContentForm() {
  const { editingContentId, setView } = useAdminStore()
  const queryClient = useQueryClient()
  const isEditing = !!editingContentId

  const { data: existingContent, isLoading: isLoadingContent } = useQuery<ContentItem>({
    queryKey: ['content', editingContentId],
    queryFn: () => fetch(`/api/discover/content/${editingContentId}`, { credentials: 'include' }).then((r) => { if (!r.ok) throw new Error('Failed to fetch content'); return r.json() }),
    enabled: isEditing,
  })

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/discover/categories', { credentials: 'include' }).then((r) => { if (!r.ok) throw new Error('Failed to fetch categories'); return r.json() }),
  })

  const form = useForm<ContentFormValues>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      title: '',
      description: '',
      source: '',
      youtubeUrl: '',
      categoryId: '',
      tags: '',
      language: 'en',
      featured: false,
      status: 'DRAFT',
      order: 0,
      thumbnail: '',
      grainTarget: 'all',
      conditionTarget: 'all',
    },
  })

  useEffect(() => {
    if (existingContent) {
      form.reset({
        title: existingContent.title,
        description: existingContent.description || '',
        source: existingContent.source || '',
        youtubeUrl: existingContent.youtubeUrl || '',
        categoryId: existingContent.categoryId || '',
        tags: existingContent.tags || '',
        language: existingContent.language || 'en',
        featured: existingContent.featured,
        status: existingContent.status,
        order: existingContent.order,
        thumbnail: existingContent.thumbnail || '',
        grainTarget: existingContent.grainTarget || 'all',
        conditionTarget: existingContent.conditionTarget || 'all',
      })
    }
  }, [existingContent, form])

  const saveMutation = useMutation({
    mutationFn: async (values: ContentFormValues) => {
      const body = {
        title: values.title,
        description: values.description,
        source: values.source,
        youtubeUrl: values.youtubeUrl || null,
        categoryId: values.categoryId || null,
        tags: values.tags,
        language: values.language,
        featured: values.featured,
        status: values.status,
        order: values.order,
        thumbnail: values.thumbnail || null,
        grainTarget: values.grainTarget,
        conditionTarget: values.conditionTarget,
      }

      if (isEditing && editingContentId) {
        const res = await fetch(`/api/discover/content/${editingContentId}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Failed to update')
        }
        return res.json()
      } else {
        const res = await fetch('/api/discover/content', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Failed to create')
        }
        return res.json()
      }
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Content updated' : 'Content created')
      queryClient.invalidateQueries({ queryKey: ['content'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setView('content')
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const watchedYoutubeUrl = form.watch('youtubeUrl')
  const youtubeId = useMemo(() => extractYoutubeId(watchedYoutubeUrl), [watchedYoutubeUrl])
  const watchedStatus = form.watch('status')

  if (isEditing && isLoadingContent) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setView('content')}
          className="cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-amber-900">
            {isEditing ? 'Edit Content' : 'Add Content'}
          </h2>
          <p className="text-sm text-amber-700/70 mt-1">
            {isEditing ? 'Update your content details' : 'Create a new content item for the PWA Discover feed'}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))} className="space-y-6">
          {/* Basic Information */}
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="text-amber-900">Basic Information</CardTitle>
              <CardDescription>This data maps directly to the PWA Discover card fields</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Grain Drying Basics – University of Nebraska" {...field} />
                    </FormControl>
                    <FormDescription>Displayed as the video title on the PWA</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Source / Channel</FormLabel>
                    <FormControl>
                      <Input placeholder="UNL Extension, GRDC, John Deere, USDA..." {...field} />
                    </FormControl>
                    <FormDescription>Channel or publisher name shown as a badge on the PWA card</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Why this is recommended</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Explain why this video is relevant for the user's current grain condition..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>This maps to the &quot;why&quot; text on the PWA Discover card</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="youtubeUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube URL</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-red-500" />
                        <Input placeholder="https://youtube.com/watch?v=..." className="pl-10" {...field} />
                      </div>
                    </FormControl>
                    {youtubeId && (
                      <FormDescription>
                        Detected ID: <code className="bg-amber-50 px-1.5 py-0.5 rounded text-amber-700 font-mono text-xs">{youtubeId}</code>
                        {youtubeId && (
                          <span className="ml-2">
                            <a
                              href={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-900"
                            >
                              <Eye className="h-3 w-3" /> Preview thumbnail
                            </a>
                          </span>
                        )}
                      </FormDescription>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="thumbnail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custom Thumbnail URL</FormLabel>
                    <FormControl>
                      <Input placeholder="Auto-filled from YouTube if empty" {...field} />
                    </FormControl>
                    <FormDescription>Override the YouTube auto-generated thumbnail (not recommended)</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* PWA Targeting */}
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="text-amber-900">PWA Targeting</CardTitle>
              <CardDescription>Control which grain types and risk conditions see this content in the PWA</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="grainTarget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Grain</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {GRAIN_TYPES.map((g) => (
                            <SelectItem key={g} value={g}>
                              {g === 'all' ? 'All Grains (universal)' : g.charAt(0).toUpperCase() + g.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>PWA users with this grain selected will see this content</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="conditionTarget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Condition</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CONDITION_TYPES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c === 'all' ? 'All Conditions (universal)' : c.charAt(0).toUpperCase() + c.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>Show when PWA risk state matches this condition</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Organization */}
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="text-amber-900">Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tags</FormLabel>
                    <FormControl>
                      <Input placeholder="Comma-separated tags" {...field} />
                    </FormControl>
                    <FormDescription>e.g. drying, emergency, wheat, storage</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="language"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Language</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="hi">Hindi</SelectItem>
                        <SelectItem value="mr">Marathi</SelectItem>
                        <SelectItem value="te">Telugu</SelectItem>
                        <SelectItem value="ta">Tamil</SelectItem>
                        <SelectItem value="kn">Kannada</SelectItem>
                        <SelectItem value="gu">Gujarati</SelectItem>
                        <SelectItem value="bn">Bengali</SelectItem>
                        <SelectItem value="pa">Punjabi</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Publishing */}
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="text-amber-900">Publishing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="DRAFT">Draft</SelectItem>
                        <SelectItem value="PUBLISHED">Published</SelectItem>
                        <SelectItem value="ARCHIVED">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {watchedStatus === 'PUBLISHED'
                        ? 'Content will be visible in the PWA Discover feed'
                        : watchedStatus === 'DRAFT'
                          ? 'Content is saved but not visible in the PWA'
                          : 'Content is archived and hidden from the PWA'}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="featured"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Featured</FormLabel>
                      <FormDescription>
                        Featured content appears first in the PWA feed
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Order</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} />
                    </FormControl>
                    <FormDescription>Lower numbers appear first (within same priority)</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setView('content')}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEditing ? 'Update Content' : 'Create Content'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
