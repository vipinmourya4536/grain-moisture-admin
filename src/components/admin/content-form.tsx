'use client'

import { useEffect, useMemo } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'
import { useAdminStore } from '@/stores/admin-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

const contentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().default(''),
  youtubeUrl: z.string().optional().default(''),
  categoryId: z.string().optional().default(''),
  tags: z.string().optional().default(''),
  language: z.string().optional().default('en'),
  featured: z.boolean().optional().default(false),
  status: z.string().optional().default('DRAFT'),
  order: z.coerce.number().int().min(0).optional().default(0),
  thumbnail: z.string().optional().default(''),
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
  youtubeUrl: string | null
  categoryId: string | null
  tags: string
  language: string
  featured: boolean
  status: string
  order: number
  thumbnail: string | null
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
      youtubeUrl: '',
      categoryId: '',
      tags: '',
      language: 'en',
      featured: false,
      status: 'DRAFT',
      order: 0,
      thumbnail: '',
    },
  })

  useEffect(() => {
    if (existingContent) {
      form.reset({
        title: existingContent.title,
        description: existingContent.description || '',
        youtubeUrl: existingContent.youtubeUrl || '',
        categoryId: existingContent.categoryId || '',
        tags: existingContent.tags || '',
        language: existingContent.language || 'en',
        featured: existingContent.featured,
        status: existingContent.status,
        order: existingContent.order,
        thumbnail: existingContent.thumbnail || '',
      })
    }
  }, [existingContent, form])

  const saveMutation = useMutation({
    mutationFn: async (values: ContentFormValues) => {
      const body = {
        title: values.title,
        description: values.description,
        youtubeUrl: values.youtubeUrl || null,
        categoryId: values.categoryId || null,
        tags: values.tags,
        language: values.language,
        featured: values.featured,
        status: values.status,
        order: values.order,
        thumbnail: values.thumbnail || null,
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
            {isEditing ? 'Update your content details' : 'Create a new content item'}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))} className="space-y-6">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="text-amber-900">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Content title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Brief description of the content"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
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
                      <Input placeholder="https://youtube.com/watch?v=..." {...field} />
                    </FormControl>
                    {youtubeId && (
                      <FormDescription>
                        Detected YouTube ID:{' '}
                        <span className="font-mono text-amber-700">{youtubeId}</span>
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
                    <FormLabel>Thumbnail URL</FormLabel>
                    <FormControl>
                      <Input placeholder="Auto-filled from YouTube if empty" {...field} />
                    </FormControl>
                    <FormDescription>
                      Leave empty to auto-generate from YouTube thumbnail
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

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
                    <FormDescription>e.g. moisture, grain, storage, wheat</FormDescription>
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
                        Mark this content as featured/highlighted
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
                    <FormDescription>Lower numbers appear first</FormDescription>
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
