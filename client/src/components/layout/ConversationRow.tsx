import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import ChannelIcon from '@/components/common/ChannelIcon';
import { formatDistanceToNow } from 'date-fns';

// Sample tags for now - will be dynamic later
const SAMPLE_TAGS = [
  { id: "t1", name: "Order", color: "gray" as const },
  { id: "t2", name: "Payment", color: "amber" as const },
  { id: "t3", name: "Complaint", color: "red" as const },
  { id: "t4", name: "Hinglish", color: "violet" as const }
];

interface Tag {
  id: string;
  name: string;
  color?: "gray" | "blue" | "green" | "amber" | "red" | "violet";
}

interface ConversationRowProps {
  thread: {
    id: string;
    subject?: string;
    channel: 'whatsapp' | 'email';
    priority: 'p0' | 'p1' | 'p2';
    status: string;
    unreadCount: number;
    lastUpdated: string;
    customer?: {
      id: string;
      name: string;
    };
  };
  isSelected?: boolean;
  onClick?: () => void;
  onTagClick?: (tagName: string) => void;
}

export default function ConversationRow({ thread, isSelected = false, onClick, onTagClick }: ConversationRowProps) {
  const customerName = thread.customer?.name || 'Unknown Customer';
  const snippet = thread.subject || 'No subject';
  const timeAgo = formatDistanceToNow(new Date(thread.lastUpdated), { addSuffix: true });
  
  // Mock tags based on thread data - in real app, these would come from the API
  const tags: Tag[] = [];
  
  // Add tags based on thread characteristics
  if (thread.channel === 'whatsapp') {
    tags.push(SAMPLE_TAGS[3]); // Hinglish
  }
  
  if (thread.priority === 'p0' || thread.priority === 'p1') {
    tags.push(SAMPLE_TAGS[2]); // Complaint
  } else {
    tags.push(SAMPLE_TAGS[0]); // Order
  }
  
  if (snippet.toLowerCase().includes('payment') || snippet.toLowerCase().includes('order')) {
    tags.push(SAMPLE_TAGS[1]); // Payment
  }

  // Show max 3 tags with overflow
  const visibleTags = tags.slice(0, 3);
  const overflowCount = Math.max(0, tags.length - 3);

  const getTagColorClasses = (color?: string) => {
    switch (color) {
      case 'blue':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
      case 'green':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
      case 'amber':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
      case 'red':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
      case 'violet':
        return 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300';
      default:
        return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
    }
  };

  return (
    <div
      className={cn(
        "flex items-start gap-3 px-3 py-3 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors conversation-item",
        isSelected && "bg-blue-50 border border-blue-200 dark:bg-blue-900/20 dark:border-blue-700 selected"
      )}
      onClick={onClick}
      data-testid={`conversation-row-${thread.id}`}
    >
      {/* Avatar/Channel Icon */}
      <div className="flex-shrink-0 mt-0.5">
        <ChannelIcon channel={thread.channel} size="sm" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Name and Time */}
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate pr-2">
            {customerName}
          </h3>
          <time className="text-xs text-zinc-500 dark:text-zinc-400 flex-shrink-0">
            {timeAgo.replace(' ago', '')}
          </time>
        </div>

        {/* Message Snippet */}
        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mb-2">
          {snippet}
        </p>

        {/* Tags */}
        <div className="flex items-center gap-1 flex-wrap">
          {visibleTags.map((tag) => (
            <Badge
              key={tag.id}
              variant="secondary"
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium border-0 cursor-pointer hover:opacity-80 transition-opacity",
                getTagColorClasses(tag.color)
              )}
              onClick={(e) => {
                e.stopPropagation();
                onTagClick?.(tag.name);
              }}
            >
              {tag.name}
            </Badge>
          ))}
          {overflowCount > 0 && (
            <Badge
              variant="secondary"
              className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 border-0"
            >
              +{overflowCount}
            </Badge>
          )}
        </div>
      </div>

      {/* Unread Badge */}
      {thread.unreadCount > 0 && (
        <div className="flex-shrink-0 mt-1">
          <Badge 
            variant="secondary" 
            className="h-5 w-5 p-0 text-[10px] flex items-center justify-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-0"
          >
            {thread.unreadCount}
          </Badge>
        </div>
      )}
    </div>
  );
}