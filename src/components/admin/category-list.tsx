'use client'

import { useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Loader2, FolderOpen, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { CategoryForm } from '@/components/admin/category-form'

interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string
  active: boolean
  order: number
  _count: { contents: number }
}

export function CategoryList() {
  const [formOpen, setFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data: categories, isLoading } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/discover/categories', { credentials: 'include' }).then((r) => { if (!r.ok) throw new Error('Failed to fetch categories'); return r.json() }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/discover/categories/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || 'Failed to delete')
      }
    },
    onSuccess: () => {
      toast.success('Category deleted')
      setDeleteId(null)
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  function handleEdit(category: Category) {
    setEditingCategory(category)
    setFormOpen(true)
  }

  function handleAdd() {
    setEditingCategory(null)
    setFormOpen(true)
  }

  function handleFormSuccess() {
    queryClient.invalidateQueries({ queryKey: ['categories'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const deleteCategory = categories?.find((c) => c.id === deleteId)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-amber-900">Categories</h2>
          <p className="text-sm text-amber-700/70 mt-1">
            {categories ? `${categories.length} categor${categories.length !== 1 ? 'ies' : 'y'}` : 'Loading...'}
          </p>
        </div>
        <Button
          onClick={handleAdd}
          className="bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Category
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        </div>
      ) : !categories || categories.length === 0 ? (
        <Card className="gap-4 py-12">
          <CardContent className="flex flex-col items-center gap-3">
            <FolderOpen className="h-12 w-12 text-amber-300" />
            <p className="text-muted-foreground">No categories yet</p>
            <Button variant="outline" onClick={handleAdd} className="mt-2 cursor-pointer">
              <Plus className="h-4 w-4 mr-2" />
              Create your first category
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Card key={category.id} className="gap-4 py-4">
              <CardHeader className="pb-0">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50">
                      <Tag className="h-4 w-4 text-amber-600" />
                    </div>
                    <div>
                      <CardTitle className="text-base text-amber-900">{category.name}</CardTitle>
                      <p className="text-xs text-muted-foreground font-normal">/{category.slug}</p>
                    </div>
                  </div>
                  <Badge variant={category.active ? 'default' : 'outline'}>
                    {category.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {category.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {category.description}
                  </p>
                )}
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>Icon: <code className="bg-amber-50 px-1.5 py-0.5 rounded text-amber-700">{category.icon}</code></span>
                  <span>{category._count.contents} content items</span>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(category)}
                    className="flex-1 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Edit
                  </Button>
                  <AlertDialog open={deleteId === category.id} onOpenChange={(open) => !open && setDeleteId(null)}>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        onClick={() => setDeleteId(category.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Category</AlertDialogTitle>
                        <AlertDialogDescription>
                          {deleteCategory && deleteCategory._count.contents > 0
                            ? `Cannot delete "${deleteCategory.name}" because it has ${deleteCategory._count.contents} content items. Reassign or delete them first.`
                            : `Are you sure you want to delete "${category.name}"? This action cannot be undone.`}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-red-600 hover:bg-red-700 cursor-pointer"
                          onClick={() => {
                            if (deleteCategory && deleteCategory._count.contents > 0) {
                              toast.error('Cannot delete category with existing content')
                              setDeleteId(null)
                              return
                            }
                            deleteMutation.mutate(category.id)
                          }}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CategoryForm
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editingCategory}
        onSuccess={handleFormSuccess}
      />
    </div>
  )
}
