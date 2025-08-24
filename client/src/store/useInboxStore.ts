import { create } from 'zustand';
import type { Thread } from '@shared/schema';

interface InboxFilters {
  channel?: string;
  priority?: string;
  status?: string;
  language?: string;
  assignedTo?: string;
  tags?: string[];
}

interface InboxState {
  // Thread management
  selectedThread: Thread | null;
  threads: Thread[];
  
  // Filters and search
  filters: InboxFilters;
  searchQuery: string;
  
  // UI state
  selectedView: string;
  showAIPanel: boolean;
  
  // Actions
  setSelectedThread: (thread: Thread | null) => void;
  setThreads: (threads: Thread[]) => void;
  setFilters: (filters: Partial<InboxFilters>) => void;
  clearFilters: () => void;
  setSearchQuery: (query: string) => void;
  setSelectedView: (view: string) => void;
  toggleAIPanel: () => void;
  
  // Thread operations
  updateThreadStatus: (threadId: string, status: string) => void;
  updateThreadPriority: (threadId: string, priority: string) => void;
  assignThread: (threadId: string, userId: string) => void;
  addTagToThread: (threadId: string, tag: string) => void;
  removeTagFromThread: (threadId: string, tag: string) => void;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  // Initial state
  selectedThread: null,
  threads: [],
  filters: {},
  searchQuery: '',
  selectedView: 'all',
  showAIPanel: true,

  // Actions
  setSelectedThread: (thread) => set({ selectedThread: thread }),
  
  setThreads: (threads) => set({ threads }),
  
  setFilters: (newFilters) => set((state) => ({
    filters: { ...state.filters, ...newFilters }
  })),
  
  clearFilters: () => set({ filters: {} }),
  
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  
  setSelectedView: (selectedView) => set({ selectedView }),
  
  toggleAIPanel: () => set((state) => ({ showAIPanel: !state.showAIPanel })),

  // Thread operations
  updateThreadStatus: (threadId, status) => set((state) => ({
    threads: state.threads.map(thread =>
      thread.id === threadId ? { ...thread, status: status as any } : thread
    ),
    selectedThread: state.selectedThread?.id === threadId 
      ? { ...state.selectedThread, status: status as any }
      : state.selectedThread
  })),

  updateThreadPriority: (threadId, priority) => set((state) => ({
    threads: state.threads.map(thread =>
      thread.id === threadId ? { ...thread, priority: priority as any } : thread
    ),
    selectedThread: state.selectedThread?.id === threadId 
      ? { ...state.selectedThread, priority: priority as any }
      : state.selectedThread
  })),

  assignThread: (threadId, userId) => set((state) => ({
    threads: state.threads.map(thread =>
      thread.id === threadId ? { ...thread, assignedTo: userId } : thread
    ),
    selectedThread: state.selectedThread?.id === threadId 
      ? { ...state.selectedThread, assignedTo: userId }
      : state.selectedThread
  })),

  addTagToThread: (threadId, tag) => set((state) => ({
    threads: state.threads.map(thread =>
      thread.id === threadId 
        ? { ...thread, tags: [...(thread.tags || []), tag] }
        : thread
    ),
    selectedThread: state.selectedThread?.id === threadId 
      ? { ...state.selectedThread, tags: [...(state.selectedThread.tags || []), tag] }
      : state.selectedThread
  })),

  removeTagFromThread: (threadId, tag) => set((state) => ({
    threads: state.threads.map(thread =>
      thread.id === threadId 
        ? { ...thread, tags: (thread.tags || []).filter(t => t !== tag) }
        : thread
    ),
    selectedThread: state.selectedThread?.id === threadId 
      ? { ...state.selectedThread, tags: (state.selectedThread.tags || []).filter(t => t !== tag) }
      : state.selectedThread
  })),
}));
