import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import ChannelIcon from "@/components/common/ChannelIcon";
import PriorityPill from "@/components/common/PriorityPill";
import LanguageBadge from "@/components/common/LanguageBadge";
import EntityChip from "@/components/common/EntityChip";
import { Brain, Smile, Frown, Meh } from "lucide-react";
import { formatDistanceToNow } from 'date-fns';
import type { Thread, Customer, AITriage } from "@shared/schema";

interface ThreadItemProps {
  thread: Thread;
  isSelected: boolean;
  onClick: () => void;
}

export default function ThreadItem({ thread, isSelected, onClick }: ThreadItemProps) {
  // Fetch customer data
  const { data: customer } = useQuery({
    queryKey: ["/api/customers", thread.customerId],
    queryFn: async () => {
      const response = await fetch(`/api/customers/${thread.customerId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch customer');
      return response.json();
    },
    enabled: !!thread.customerId,
  });

  // Fetch AI triage data
  const { data: aiTriage } = useQuery({
    queryKey: ['threads', thread.id, 'ai-triage'],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${thread.id}/ai-triage`, {
        credentials: 'include',
      });
      if (!response.ok) return null;
      return response.json();
    },
  });

  // Fetch last message (for preview)
  const { data: messages } = useQuery({
    queryKey: ['threads', thread.id, 'messages'],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${thread.id}/messages?limit=1&order=desc`, {
        credentials: 'include',
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  const lastMessage = messages?.[0];
  
  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <Smile className="w-3 h-3 text-green-500" />;
      case 'negative': return <Frown className="w-3 h-3 text-red-500" />;
      default: return <Meh className="w-3 h-3 text-yellow-500" />;
    }
  };

  const formatSLATime = (lastUpdated: string) => {
    const now = new Date();
    const updated = new Date(lastUpdated);
    const diffHours = Math.floor((now.getTime() - updated.getTime()) / (1000 * 60 * 60));
    
    if (diffHours > 4) return { text: `${diffHours}h overdue`, className: 'sla-critical' };
    if (diffHours > 2) return { text: `${4 - diffHours}h remaining`, className: 'sla-warning' };
    return { text: `${4 - diffHours}h ${Math.floor(((4 - diffHours) * 60) % 60)}m`, className: 'sla-safe' };
  };

  const slaInfo = thread.lastUpdated ? formatSLATime(thread.lastUpdated.toString()) : { text: 'No data', className: 'sla-unknown' };

  return (
    <div 
      className={`cursor-pointer transition-colors border-b border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700/50 ${
        isSelected ? 'thread-item-selected' : 'thread-item'
      }`}
      onClick={onClick}
      data-testid={`thread-item-${thread.id}`}
    >
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {/* Channel Icon */}
            <ChannelIcon 
              channel={thread.channel} 
              className="w-10 h-10 flex-shrink-0"
              data-testid={`channel-icon-${thread.id}`}
            />
            
            <div className="flex-1 min-w-0">
              {/* Customer Info */}
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate" data-testid={`customer-name-${thread.id}`}>
                  {customer?.name || 'Unknown Customer'}
                </h3>
                {customer?.labels?.map((label: string, index: number) => (
                  <Badge 
                    key={index} 
                    variant={label === 'VIP' ? 'default' : 'secondary'} 
                    className="text-xs"
                    data-testid={`customer-label-${thread.id}-${index}`}
                  >
                    {label}
                  </Badge>
                ))}
                {customer?.locale && <LanguageBadge language={customer.locale} />}
              </div>
              
              {/* Last Message Preview */}
              {lastMessage && (
                <p className="text-sm text-gray-600 dark:text-gray-300 truncate mb-2" data-testid={`last-message-${thread.id}`}>
                  {lastMessage.text || 'Media message'}
                </p>
              )}
              
              {/* Tags & Entities */}
              <div className="flex items-center space-x-2 mb-2">
                {/* Auto tags from thread */}
                {thread.tags?.slice(0, 2).map((tag, index) => (
                  <Badge 
                    key={index} 
                    variant="secondary" 
                    className="text-xs"
                    data-testid={`thread-tag-${thread.id}-${index}`}
                  >
                    {tag}
                  </Badge>
                ))}
                
                {/* AI generated tags */}
                {aiTriage?.autoTags?.slice(0, 1).map((tag: string, index: number) => (
                  <Badge 
                    key={`ai-${index}`} 
                    variant="outline" 
                    className="text-xs text-yellow-600 dark:text-yellow-400"
                    data-testid={`ai-tag-${thread.id}-${index}`}
                  >
                    {tag}
                  </Badge>
                ))}
                
                {/* Entity chips */}
                {aiTriage?.keyEntities?.slice(0, 1).map((entity: any, index: number) => (
                  <EntityChip 
                    key={index}
                    type={entity.type}
                    value={entity.value}
                    data-testid={`entity-chip-${thread.id}-${index}`}
                  />
                ))}
              </div>
              
              {/* AI Insights */}
              {aiTriage && (
                <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center" data-testid={`ai-intent-${thread.id}`}>
                    <Brain className="w-3 h-3 mr-1 text-primary-500" />
                    Intent: {aiTriage.intent.replace('_', ' ')}
                  </span>
                  <span className="flex items-center" data-testid={`ai-sentiment-${thread.id}`}>
                    {getSentimentIcon(aiTriage.sentiment)}
                    <span className="ml-1 capitalize">{aiTriage.sentiment}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
          
          {/* Right Side Info */}
          <div className="flex flex-col items-end space-y-2 flex-shrink-0">
            <div className="flex items-center space-x-2">
              <PriorityPill priority={thread.priority || 'p2'} />
              <span className="text-xs text-gray-500 dark:text-gray-400" data-testid={`last-updated-${thread.id}`}>
                {thread.lastUpdated ? formatDistanceToNow(new Date(thread.lastUpdated), { addSuffix: true }) : 'No date'}
              </span>
            </div>
            
            {thread.unreadCount && thread.unreadCount > 0 && (
              <Badge 
                className="bg-primary-500 text-white text-xs px-2 py-1 rounded-full"
                data-testid={`unread-count-${thread.id}`}
              >
                {thread.unreadCount}
              </Badge>
            )}
            
            <div className={`text-xs font-medium ${slaInfo.className}`} data-testid={`sla-info-${thread.id}`}>
              SLA: {slaInfo.text}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
