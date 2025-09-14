import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Search, X, Filter, ChevronDown, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import ConversationRow from './ConversationRow';
import { Skeleton } from '@/components/ui/skeleton';

interface PanelBProps {
  width: number;
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
  activeQueue?: string;
}

export default function PanelB({ width, selectedThreadId, onThreadSelect, activeQueue = 'all' }: PanelBProps) {
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  
  // Debounce search query to avoid excessive API calls
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('updated'); // 'updated', 'priority_score', 'created'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc', 'desc'

  // Enhanced search with debouncing for better performance
  const { data: threads, isLoading } = useQuery<any[]>({
    queryKey: ['threads', sortBy, sortOrder, debouncedSearchQuery, activeQueue], // Include activeQueue in key
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);
      if (debouncedSearchQuery.trim()) {
        params.append('search', debouncedSearchQuery);
      }
      const response = await fetch(`/api/threads?${params.toString()}`, {
        credentials: 'include'
      });
      return response.json();
    },
    enabled: isAuthenticated,
    staleTime: 30000, // 30 seconds
    refetchOnWindowFocus: false,
    refetchInterval: false, // Disable automatic refetching
  });
  
  // Additional query for enhanced message content search
  const { data: messageSearchResults } = useQuery<any[]>({
    queryKey: ['/api/messages/search', debouncedSearchQuery],
    queryFn: async () => {
      if (!debouncedSearchQuery.trim()) return [];
      const response = await fetch(`/api/messages/search?q=${encodeURIComponent(debouncedSearchQuery)}`, {
        credentials: 'include'
      });
      if (!response.ok) return [];
      return response.json();
    },
    enabled: isAuthenticated && debouncedSearchQuery.trim().length > 2,
    staleTime: 30000, // 30 seconds
    refetchOnWindowFocus: false,
  });

  const handleTagFilter = (tagName: string) => {
    if (selectedTags.includes(tagName)) {
      setSelectedTags(selectedTags.filter(tag => tag !== tagName));
    } else {
      setSelectedTags([...selectedTags, tagName]);
    }
  };

  const clearTagFilter = (tagName: string) => {
    setSelectedTags(selectedTags.filter(tag => tag !== tagName));
  };

  const clearAllFilters = () => {
    setSelectedTags([]);
    setSearchQuery('');
  };

  if (isLoading) {
    return (
      <div className="bg-white border-r border-zinc-200 flex flex-col" style={{ width: `${width}px` }}>
        <div className="p-4 border-b border-zinc-100">
          <Skeleton className="h-9 w-full mb-2" />
        </div>
        <div className="p-2 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 px-3 py-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
                <div className="flex gap-1">
                  <Skeleton className="h-4 w-12 rounded-full" />
                  <Skeleton className="h-4 w-16 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-3 w-8" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!threads || threads.length === 0) {
    return (
      <div className="bg-white border-r border-zinc-200 flex flex-col" style={{ width: `${width}px` }}>
        <div className="p-4 border-b border-zinc-100">
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">Conversations</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
              data-testid="input-search-conversations"
            />
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center px-4">
            <div className="text-zinc-400 text-sm mb-2">No conversations yet</div>
            <div className="text-zinc-500 text-xs">
              Connect a channel to start receiving messages
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Enhanced search processing with natural language support
  const processSearchQuery = (query: string) => {
    const lowerQuery = query.toLowerCase().trim();
    
    // Natural language patterns
    const patterns = {
      complaints: ['complaint', 'complain', 'issue', 'problem', 'unhappy', 'dissatisfied'],
      today: ['today', 'today\'s', 'this morning', 'this afternoon'],
      urgent: ['urgent', 'high priority', 'asap', 'emergency'],
      payment: ['payment', 'pay', 'money', 'amount', 'bill', 'invoice'],
      delivery: ['delivery', 'ship', 'courier', 'dispatch', 'receive']
    };
    
    const queryInfo = {
      isNaturalLanguage: false,
      categories: [] as string[],
      keywords: lowerQuery.split(' ').filter(w => w.length > 2)
    };
    
    // Check for natural language patterns
    Object.entries(patterns).forEach(([category, words]) => {
      if (words.some(word => lowerQuery.includes(word))) {
        queryInfo.isNaturalLanguage = true;
        queryInfo.categories.push(category);
      }
    });
    
    return queryInfo;
  };
  
  const searchInfo = processSearchQuery(debouncedSearchQuery);
  
  // Helper function to generate tags for a thread
  const generateThreadTags = (thread: any): string[] => {
    const threadTags: string[] = [];
    
    // Language tags based on channel and content analysis
    if (thread.channel === 'whatsapp') {
      threadTags.push('Hinglish');
    } else if (thread.channel === 'email') {
      threadTags.push('English');
    }
    
    // Add some variety for demo purposes
    if (thread.customer?.name?.includes('Kumar') || thread.customer?.name?.includes('Sharma')) {
      threadTags.push('Hindi');
    }
    if (thread.customer?.name?.includes('John') || thread.customer?.name?.includes('David')) {
      threadTags.push('International');
    }
    
    // Priority and status tags
    if (thread.priority === 'p0' || thread.priority === 'p1') {
      threadTags.push('High Priority');
      threadTags.push('Complaint');
    } else {
      threadTags.push('Low Priority');
      threadTags.push('Query');
    }
    
    // Content-based tags
    if (thread.subject?.toLowerCase().includes('payment') || thread.subject?.toLowerCase().includes('order')) {
      threadTags.push('Payment');
    }
    if (thread.subject?.toLowerCase().includes('delivery') || thread.subject?.toLowerCase().includes('shipping')) {
      threadTags.push('Delivery');
    }
    if (thread.subject?.toLowerCase().includes('refund') || thread.subject?.toLowerCase().includes('return')) {
      threadTags.push('Refund');
    }
    
    // Channel tags
    threadTags.push(thread.channel === 'whatsapp' ? 'WhatsApp' : 'Email');
    
    // Status tags
    if (thread.status === 'unassigned') threadTags.push('Unassigned');
    if (thread.unreadCount > 0) threadTags.push('Unread');
    
    return threadTags;
  };

  // Enhanced filtering with message content search
  const filteredThreads = threads?.filter(thread => {
    const queryInfo = searchInfo;
    
    // Search matching (only if there's a search query)
    let searchMatch = true;
    if (debouncedSearchQuery.trim()) {
      // Basic text matching
      const basicMatch = thread.subject?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        thread.customer?.name?.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
      
      // Natural language query matching
      let nlMatch = false;
      if (queryInfo.isNaturalLanguage) {
        if (queryInfo.categories.includes('complaints')) {
          nlMatch = thread.priority === 'p0' || thread.priority === 'p1';
        }
        if (queryInfo.categories.includes('today')) {
          const today = new Date().toDateString();
          const threadDate = new Date(thread.lastUpdated).toDateString();
          nlMatch = nlMatch || threadDate === today;
        }
        if (queryInfo.categories.includes('urgent')) {
          nlMatch = nlMatch || thread.priority === 'p0';
        }
        if (queryInfo.categories.includes('payment')) {
          nlMatch = nlMatch || thread.subject?.toLowerCase().includes('payment') ||
            thread.subject?.toLowerCase().includes('order');
        }
        if (queryInfo.categories.includes('delivery')) {
          nlMatch = nlMatch || thread.subject?.toLowerCase().includes('delivery') ||
            thread.subject?.toLowerCase().includes('ship');
        }
      }
      
      // Check if thread ID matches any message search results
      const hasMessageMatch = messageSearchResults?.some(
        (result: any) => result.threadId === thread.id
      );
      
      searchMatch = basicMatch || hasMessageMatch || (queryInfo.isNaturalLanguage && nlMatch);
    }
    
    // Tag filtering
    const threadTags = generateThreadTags(thread);
    const matchesTags = selectedTags.length === 0 || 
      selectedTags.some(tag => threadTags.includes(tag));

    // Queue filtering logic
    const matchesQueue = (() => {
      switch (activeQueue) {
        case 'all':
          return true;
        case 'unassigned':
          return thread.status === 'unassigned';
        case 'high-priority':
          return thread.priority === 'p0' || thread.priority === 'p1';
        case 'sla-risk':
          return thread.priority === 'p0'; // P0 are SLA risk
        case 'hinglish':
          return thread.channel === 'whatsapp'; // WhatsApp typically has Hinglish
        default:
          return true;
      }
    })();

    // Combine all matching criteria properly
    return searchMatch && matchesTags && matchesQueue;
  });

  return (
    <div className="bg-white border-r border-zinc-200 flex flex-col" style={{ width: `${width}px` }}>
      {/* Header */}
      <div className="p-4 border-b border-zinc-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-zinc-900">Conversations</h2>
          <div className="flex items-center gap-2">
            {/* Sort Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-xs text-zinc-600"
                  data-testid="button-sort-conversations"
                >
                  <ArrowUpDown className="h-3 w-3 mr-1" />
                  Sort
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                {[
                  { value: 'priority_score', label: 'Priority Score' },
                  { value: 'updated', label: 'Last Updated' },
                  { value: 'created', label: 'Created Date' }
                ].map((option) => (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={sortBy === option.value}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSortBy(option.value);
                      }
                    }}
                  >
                    {option.label}
                    {sortBy === option.value && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0 ml-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                        }}
                      >
                        {sortOrder === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                      </Button>
                    )}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Badge variant="secondary" className="text-xs">
              {filteredThreads.length}
            </Badge>
          </div>
        </div>
        
        {/* Search and Filter */}
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
              data-testid="input-search-conversations"
            />
          </div>
          
          {/* Filter Dropdown */}
          <DropdownMenu open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-9 px-3 border-zinc-200"
                data-testid="button-filter-conversations"
              >
                <Filter className="h-4 w-4 mr-1" />
                Filter
                <ChevronDown className="h-4 w-4 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {/* Language Filters */}
              <DropdownMenuLabel>Language</DropdownMenuLabel>
              {['Hinglish', 'English', 'Hindi', 'International'].map((lang) => (
                <DropdownMenuCheckboxItem
                  key={lang}
                  checked={selectedTags.includes(lang)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedTags([...selectedTags, lang]);
                    } else {
                      setSelectedTags(selectedTags.filter(tag => tag !== lang));
                    }
                  }}
                >
                  {lang}
                </DropdownMenuCheckboxItem>
              ))}
              
              <DropdownMenuSeparator />
              
              {/* Priority Filters */}
              <DropdownMenuLabel>Priority</DropdownMenuLabel>
              {['High Priority', 'Low Priority'].map((priority) => (
                <DropdownMenuCheckboxItem
                  key={priority}
                  checked={selectedTags.includes(priority)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedTags([...selectedTags, priority]);
                    } else {
                      setSelectedTags(selectedTags.filter(tag => tag !== priority));
                    }
                  }}
                >
                  {priority}
                </DropdownMenuCheckboxItem>
              ))}
              
              <DropdownMenuSeparator />
              
              {/* Category Filters */}
              <DropdownMenuLabel>Category</DropdownMenuLabel>
              {['Complaint', 'Query', 'Payment', 'Delivery', 'Refund'].map((category) => (
                <DropdownMenuCheckboxItem
                  key={category}
                  checked={selectedTags.includes(category)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedTags([...selectedTags, category]);
                    } else {
                      setSelectedTags(selectedTags.filter(tag => tag !== category));
                    }
                  }}
                >
                  {category}
                </DropdownMenuCheckboxItem>
              ))}
              
              <DropdownMenuSeparator />
              
              {/* Channel & Status Filters */}
              <DropdownMenuLabel>Channel & Status</DropdownMenuLabel>
              {['WhatsApp', 'Email', 'Unassigned', 'Unread'].map((filter) => (
                <DropdownMenuCheckboxItem
                  key={filter}
                  checked={selectedTags.includes(filter)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedTags([...selectedTags, filter]);
                    } else {
                      setSelectedTags(selectedTags.filter(tag => tag !== filter));
                    }
                  }}
                >
                  {filter}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Active Filters */}
        {(selectedTags.length > 0 || searchQuery) && (
          <div className="flex items-center gap-2 flex-wrap">
            {selectedTags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="text-xs flex items-center gap-1"
              >
                {tag}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-3 w-3 p-0 hover:bg-transparent"
                  onClick={() => clearTagFilter(tag)}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            ))}
            {(selectedTags.length > 0 || searchQuery) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs text-zinc-500"
                onClick={clearAllFilters}
              >
                Clear all
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="space-y-1">
          {filteredThreads.map((thread, index) => (
            <ConversationRow 
              key={`${thread.id}-${index}`}
              thread={thread} 
              isSelected={selectedThreadId === thread.id}
              onClick={() => onThreadSelect?.(thread.id)}
              onTagClick={handleTagFilter}
            />
          ))}
        </div>
      </div>
    </div>
  );
}