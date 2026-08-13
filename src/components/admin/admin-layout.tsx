'use client'

import { useSession, signOut } from 'next-auth/react'
import { useAdminStore } from '@/stores/admin-store'
import { LoginPage } from '@/components/admin/login-page'
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  ArrowUpDown,
  Settings,
  LogOut,
  Menu,
  Wheat,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { useState } from 'react'

type AdminView = 'dashboard' | 'content' | 'add-content' | 'edit-content' | 'categories' | 'ordering' | 'settings'

const navItems: { view: AdminView; label: string; icon: React.ElementType }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { view: 'content', label: 'Content', icon: FileText },
  { view: 'categories', label: 'Categories', icon: FolderOpen },
  { view: 'ordering', label: 'Ordering', icon: ArrowUpDown },
  { view: 'settings', label: 'Settings', icon: Settings },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { currentView, setView } = useAdminStore()

  function handleNav(view: AdminView) {
    setView(view)
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500">
          <Wheat className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-amber-900 text-base leading-tight">Discover Admin</h1>
          <p className="text-xs text-amber-600/70">Content Management</p>
        </div>
      </div>
      <Separator className="bg-amber-200/50" />
      <ScrollArea className="flex-1 px-3 py-3">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              currentView === item.view ||
              (item.view === 'content' &&
                (currentView === 'add-content' || currentView === 'edit-content'))
            return (
              <button
                key={item.view}
                onClick={() => handleNav(item.view)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'bg-amber-100 text-amber-900'
                    : 'text-amber-800/70 hover:bg-amber-50 hover:text-amber-900'
                )}
              >
                <Icon className={cn('h-4 w-4', isActive ? 'text-amber-600' : 'text-amber-500')} />
                {item.label}
              </button>
            )
          })}
        </nav>
      </ScrollArea>
      <Separator className="bg-amber-200/50" />
      <div className="p-3">
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600/80 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  )
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const isMobile = useIsMobile()
  const [sheetOpen, setSheetOpen] = useState(false)

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-amber-50/30">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-amber-300 border-t-amber-600" />
          <p className="text-sm text-amber-700">Loading...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <LoginPage />
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <aside className="hidden md:flex w-64 flex-col border-r border-amber-200/50 bg-white shrink-0">
          <SidebarContent />
        </aside>
      )}

      {/* Mobile Header */}
      {isMobile && (
        <div className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-3 border-b border-amber-200/50 bg-white px-4">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-amber-700 cursor-pointer">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <SidebarContent onNavigate={() => setSheetOpen(false)} />
            </SheetContent>
          </Sheet>
          <Wheat className="h-5 w-5 text-amber-500" />
          <span className="font-semibold text-amber-900">Discover Admin</span>
        </div>
      )}

      {/* Main Content */}
      <main className={cn('flex-1 overflow-auto', isMobile ? 'pt-14' : '')}>
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      {/* Sticky Footer */}
      <footer className="mt-auto border-t border-amber-100 bg-white/80 backdrop-blur-sm">
        <div className="px-4 md:px-6 lg:px-8 py-3 max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Wheat className="h-3.5 w-3.5 text-amber-500" />
            <span>Discover Admin Panel</span>
            <span className="text-amber-300">·</span>
            <span>Grain Moisture Monitor</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="hidden sm:inline">Secure Admin Panel</span>
            <span className="hidden sm:inline text-amber-300">·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
