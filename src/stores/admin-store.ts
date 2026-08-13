import { create } from "zustand"

type AdminView = "dashboard" | "content" | "add-content" | "edit-content" | "categories" | "ordering" | "settings"

interface AdminState {
  currentView: AdminView
  editingContentId: string | null
  editingCategoryId: string | null
  sidebarOpen: boolean
  contentFilter: {
    status: string
    categoryId: string | null
    search: string
  }
  setView: (view: AdminView) => void
  editContent: (id: string) => void
  editCategory: (id: string) => void
  setSidebarOpen: (open: boolean) => void
  setContentFilter: (filter: Partial<AdminState["contentFilter"]>) => void
  resetContentFilter: () => void
}

const defaultFilter = { status: "ALL", categoryId: null, search: "" }

export const useAdminStore = create<AdminState>((set) => ({
  currentView: "dashboard",
  editingContentId: null,
  editingCategoryId: null,
  sidebarOpen: true,
  contentFilter: { ...defaultFilter },
  setView: (view) => set({ currentView: view, editingContentId: null, editingCategoryId: null }),
  editContent: (id) => set({ currentView: "edit-content", editingContentId: id }),
  editCategory: (id) => set({ editingCategoryId: id }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setContentFilter: (filter) =>
    set((state) => ({ contentFilter: { ...state.contentFilter, ...filter } })),
  resetContentFilter: () => set({ contentFilter: { ...defaultFilter } }),
}))