import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ChevronLeft, 
  Search, 
  Inbox, 
  UserRound, 
  Flag, 
  AlarmClock, 
  Languages,
  Filter,
  Brain,
  MessageSquare
} from 'lucide-react';
import ConversationList from './ConversationList';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface SidebarProps {
  collapsed: boolean;
  width: number;
  onToggle: () => void;
  onResize: (width: number) => void;
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
}

export default function Sidebar({ collapsed, width, onToggle, onResize, selectedThreadId, onThreadSelect }: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [insightsExpanded, setInsightsExpanded] = useState(false);

  const queues = [
    { id: 'all', name: 'All', icon: Inbox, count: 12 },
    { id: 'unassigned', name: 'Unassigned', icon: UserRound, count: 3 },
    { id: 'high-priority', name: 'High Priority', icon: Flag, count: 2 },
    { id: 'sla-risk', name: 'SLA Risk', icon: AlarmClock, count: 1 },
    { id: 'hinglish', name: 'Hinglish', icon: Languages, count: 5 },
  ];

  if (collapsed) {
    return (
      <div className="w-16 bg-white border-r border-zinc-200 flex flex-col items-center py-4 space-y-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="h-8 w-8"
          data-testid="button-expand-sidebar"
        >
          <MessageSquare className="h-4 w-4" />
        </Button>
        <Separator />
        {queues.slice(0, 4).map((queue) => {
          const Icon = queue.icon;
          return (
            <Button
              key={queue.id}
              variant="ghost"
              size="icon"
              className="h-8 w-8 relative"
              data-testid={`button-queue-${queue.id}`}
            >
              <Icon className="h-4 w-4" />
              {queue.count > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-1 -right-1 h-4 w-4 p-0 text-[10px] flex items-center justify-center"
                >
                  {queue.count}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>
    );
  }

  return (
    <div 
      className="bg-white border-r border-zinc-200 flex flex-col"
      style={{ width: Math.max(260, Math.min(420, width)) }}
    >
      {/* Header */}
      <div className="p-4 border-b border-zinc-100">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-semibold text-zinc-900">CRM360</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-8 w-8"
            data-testid="button-collapse-sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Search */}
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

      <div className="flex-1 overflow-y-auto">
        {/* Conversations */}
        <div className="p-2">
          <div className="flex items-center justify-between px-2 py-2 mb-2">
            <h2 className="text-sm font-medium text-zinc-700">Conversations</h2>
            <Badge variant="secondary" className="text-xs">
              12
            </Badge>
          </div>
          <ConversationList 
            searchQuery={searchQuery} 
            selectedThreadId={selectedThreadId}
            onThreadSelect={onThreadSelect}
          />
        </div>

        <Separator className="mx-4" />

        {/* Queues */}
        <div className="p-2">
          <h2 className="text-sm font-medium text-zinc-700 px-2 py-2 mb-2">Queues</h2>
          <div className="space-y-1">
            {queues.map((queue) => {
              const Icon = queue.icon;
              return (
                <Button
                  key={queue.id}
                  variant="ghost"
                  className="w-full justify-between h-9 px-2"
                  data-testid={`button-queue-${queue.id}`}
                >
                  <div className="flex items-center space-x-2">
                    <Icon className="h-4 w-4 text-zinc-500" />
                    <span className="text-sm">{queue.name}</span>
                  </div>
                  {queue.count > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {queue.count}
                    </Badge>
                  )}
                </Button>
              );
            })}
          </div>
        </div>

        <Separator className="mx-4" />

        {/* Filters - Collapsed by default */}
        <Collapsible open={filtersExpanded} onOpenChange={setFiltersExpanded}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between h-9 px-4 py-2"
              data-testid="button-toggle-filters"
            >
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-zinc-500" />
                <span className="text-sm font-medium text-zinc-700">Filters</span>
              </div>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="px-2 pb-2">
            <div className="space-y-2 text-sm text-zinc-600">
              <div>Channel: All</div>
              <div>Priority: All</div>
              <div>Language: All</div>
              <div>Status: All</div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <Separator className="mx-4" />

        {/* AI Insights - Collapsed by default */}
        <Collapsible open={insightsExpanded} onOpenChange={setInsightsExpanded}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between h-9 px-4 py-2"
              data-testid="button-toggle-insights"
            >
              <div className="flex items-center space-x-2">
                <Brain className="h-4 w-4 text-zinc-500" />
                <span className="text-sm font-medium text-zinc-700">AI Insights</span>
              </div>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="px-2 pb-2">
            <div className="space-y-2 text-sm text-zinc-600">
              <div>Spike Alert: None</div>
              <div>SLA Risk: 1 conversation</div>
              <div>Sentiment: Mostly positive</div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}