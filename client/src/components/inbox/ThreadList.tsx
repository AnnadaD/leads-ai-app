import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useInboxStore } from "@/store/useInboxStore";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import ThreadItem from "./ThreadItem";
import { Search, RefreshCw, MoreHorizontal } from "lucide-react";
import { POLLING_INTERVALS } from "@/lib/utils/constants";
import type { Thread } from "@shared/schema";

export default function ThreadList() {
  const { filters, selectedThread, setSelectedThread } = useInboxStore();
  const { isAuthenticated } = useAuth();
  const [sortBy, setSortBy] = useState('lastUpdated');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: threads, isLoading, refetch } = useQuery({
    queryKey: ['threads'],
    queryFn: async () => {
      const params = new URLSearchParams();
      
      // Add filters to query parameters
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      params.append('limit', '50');
      
      const response = await fetch(`/api/threads?${params.toString()}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    enabled: isAuthenticated, // Only fetch when authenticated
    refetchInterval: POLLING_INTERVALS.THREADS, // Poll every 30 seconds
    staleTime: 5000, // Consider data stale after 5 seconds
    refetchOnWindowFocus: true, // Refetch when user returns to tab
  });

  const filteredThreads = threads?.filter((thread: Thread) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      thread.subject?.toLowerCase().includes(query) ||
      thread.id.toLowerCase().includes(query)
    );
  }) || [];

  const handleThreadSelect = (thread: Thread) => {
    setSelectedThread(thread);
  };

  const handleRefresh = () => {
    refetch();
  };

  return (
    <div className="flex flex-col h-full min-h-0" data-testid="thread-list">
      {/* Thread List Header */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Conversations</h2>
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleRefresh}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg"
              title="Refresh"
              data-testid="button-refresh-threads"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg"
              title="Bulk Actions"
              data-testid="button-bulk-actions"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-threads"
          />
        </div>
        
        {/* Sort & View Options */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
            <span>Sort by:</span>
            <select 
              className="border-0 bg-transparent text-gray-700 dark:text-gray-300 focus:ring-0 text-sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              data-testid="select-sort-threads"
            >
              <option value="lastUpdated">Last Updated</option>
              <option value="priority">Priority</option>
              <option value="customer">Customer Name</option>
              <option value="channel">Channel</option>
            </select>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400" data-testid="text-thread-count">
            {filteredThreads.length} conversations
          </div>
        </div>
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto virtual-scroll">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse p-4 border-b border-gray-200 dark:border-neutral-700">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
                    <div className="flex space-x-2">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredThreads.length > 0 ? (
          <div data-testid="thread-list-items">
            {filteredThreads.map((thread: Thread) => (
              <ThreadItem
                key={thread.id}
                thread={thread}
                isSelected={selectedThread?.id === thread.id}
                onClick={() => handleThreadSelect(thread)}
              />
            ))}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No conversations found</h3>
              <p className="text-gray-500 dark:text-gray-400">
                Try adjusting your filters or search terms
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
