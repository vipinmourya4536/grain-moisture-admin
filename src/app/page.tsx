'use client'

import { AdminSessionProvider } from '@/components/admin/session-provider'
import { AdminLayout } from '@/components/admin/admin-layout'
import { DashboardView } from '@/components/admin/dashboard-view'
import { ContentList } from '@/components/admin/content-list'
import { ContentForm } from '@/components/admin/content-form'
import { CategoryList } from '@/components/admin/category-list'
import { OrderView } from '@/components/admin/order-view'
import { useAdminStore } from '@/stores/admin-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Settings } from 'lucide-react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

function SettingsPlaceholder() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-amber-900">Settings</h2>
        <p className="text-sm text-amber-700/70 mt-1">Application settings and configuration</p>
      </div>
      <Card className="gap-4 py-12">
        <CardContent className="flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <Settings className="h-8 w-8 text-amber-400" />
          </div>
          <CardTitle className="text-lg text-amber-900">Coming Soon</CardTitle>
          <CardDescription className="text-center">
            Settings panel is under development. Check back later for configuration options.
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  )
}

function AdminContent() {
  const { currentView } = useAdminStore()

  switch (currentView) {
    case 'dashboard':
      return <DashboardView />
    case 'content':
      return <ContentList />
    case 'add-content':
    case 'edit-content':
      return <ContentForm />
    case 'categories':
      return <CategoryList />
    case 'ordering':
      return <OrderView />
    case 'settings':
      return <SettingsPlaceholder />
    default:
      return <DashboardView />
  }
}

export default function Home() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <AdminSessionProvider>
        <AdminLayout>
          <AdminContent />
        </AdminLayout>
      </AdminSessionProvider>
    </QueryClientProvider>
  )
}
