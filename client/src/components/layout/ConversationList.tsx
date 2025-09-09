import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import ConversationRow from './ConversationRow';
import { Skeleton } from '@/components/ui/skeleton';

interface ConversationListProps {
  searchQuery: string;
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
}

export default function ConversationList({ searchQuery, selectedThreadId, onThreadSelect }: ConversationListProps) {
  const { isAuthenticated } = useAuth();
  
  const { data: threads, isLoading } = useQuery<any[]>({
    queryKey: ['/api/threads'],
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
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
    );
  }

  if (!threads || threads.length === 0) {
    return (
      <div className="px-3 py-8 text-center">
        <div className="text-zinc-400 text-sm mb-2">No conversations yet</div>
        <div className="text-zinc-500 text-xs">
          Connect a channel to start receiving messages
        </div>
      </div>
    );
  }

  const filteredThreads = threads.filter(thread => 
    !searchQuery || 
    thread.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    thread.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-1">
      {filteredThreads.map((thread) => (
        <ConversationRow 
          key={thread.id} 
          thread={thread} 
          isSelected={selectedThreadId === thread.id}
          onClick={() => onThreadSelect?.(thread.id)}
        />
      ))}
    </div>
  );
}