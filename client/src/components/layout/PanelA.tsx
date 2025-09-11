import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Inbox, 
  UserRound, 
  Flag, 
  AlarmClock, 
  Languages,
  Filter,
  Brain,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface PanelAProps {
  collapsed: boolean;
  onToggle: () => void;
  width: number;
  activeQueue?: string;
  onQueueChange?: (queue: string) => void;
}

export default function PanelA({ collapsed, onToggle, width, activeQueue = 'all', onQueueChange }: PanelAProps) {
  const [queuesExpanded, setQueuesExpanded] = useState(true); // Queues expanded by default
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
      <div className="bg-white border-r border-zinc-200 flex flex-col items-center py-4 space-y-4" style={{ width: '64px' }}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggle}
                className="h-8 w-8"
                data-testid="button-expand-panel-a"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Expand sidebar</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        <Separator />
        
        {queues.slice(0, 4).map((queue) => {
          const Icon = queue.icon;
          return (
            <TooltipProvider key={queue.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={activeQueue === queue.id ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 relative"
                    onClick={() => onQueueChange?.(queue.id)}
                    data-testid={`button-queue-${queue.id}`}
                  >
                    <Icon className="h-4 w-4" />
                    {queue.count > 0 && (
                      <Badge 
                        variant="secondary" 
                        className="absolute -top-1 -right-1 h-4 w-4 p-0 text-[10px] flex items-center justify-center bg-blue-50 text-blue-700 border-0"
                      >
                        {queue.count}
                      </Badge>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>{queue.name}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}

        <Separator />

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                data-testid="button-filters-collapsed"
              >
                <Filter className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Filters</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                data-testid="button-insights-collapsed"
              >
                <Brain className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>AI Insights</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    );
  }

  return (
    <div className="bg-white border-r border-zinc-200 flex flex-col" style={{ width: `${width}px` }}>
      {/* Header */}
      <div className="p-4 border-b border-zinc-100">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-semibold text-zinc-900">CRM360</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-8 w-8"
            data-testid="button-collapse-panel-a"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Queues - Now Collapsible */}
        <Collapsible open={queuesExpanded} onOpenChange={setQueuesExpanded}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between h-9 px-4 py-2"
              data-testid="button-toggle-queues"
            >
              <div className="flex items-center space-x-2">
                <Inbox className="h-4 w-4 text-zinc-500" />
                <span className="text-sm font-medium text-zinc-700">Queues</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary" className="text-xs">
                  {queues.reduce((sum, q) => sum + q.count, 0)}
                </Badge>
                <ChevronRight className={`h-3 w-3 text-zinc-400 transition-transform duration-200 ${queuesExpanded ? 'rotate-90' : ''}`} />
              </div>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="px-2 pb-2">
            <div className="space-y-1 mt-2">
              {queues.map((queue) => {
                const Icon = queue.icon;
                return (
                  <Button
                    key={queue.id}
                    variant={activeQueue === queue.id ? "secondary" : "ghost"}
                    className="w-full justify-between h-9 px-2"
                    onClick={() => onQueueChange?.(queue.id)}
                    data-testid={`button-queue-${queue.id}`}
                  >
                    <div className="flex items-center space-x-2">
                      <Icon className="h-4 w-4 text-zinc-500" />
                      <span className="text-sm">{queue.name}</span>
                    </div>
                    {queue.count > 0 && (
                      <Badge 
                        variant="secondary" 
                        className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        {queue.count}
                      </Badge>
                    )}
                  </Button>
                );
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>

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
            <div className="space-y-3 p-2">
              <div>
                <label className="text-xs font-medium text-zinc-600">Channel</label>
                <div className="mt-1 space-x-1">
                  <Badge variant="outline" className="text-xs">All</Badge>
                  <Badge variant="outline" className="text-xs">WhatsApp</Badge>
                  <Badge variant="outline" className="text-xs">Email</Badge>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600">Priority</label>
                <div className="mt-1 space-x-1">
                  <Badge variant="outline" className="text-xs">All</Badge>
                  <Badge variant="outline" className="text-xs">P0</Badge>
                  <Badge variant="outline" className="text-xs">P1</Badge>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600">Language</label>
                <div className="mt-1 space-x-1">
                  <Badge variant="outline" className="text-xs">All</Badge>
                  <Badge variant="outline" className="text-xs">Hindi</Badge>
                  <Badge variant="outline" className="text-xs">English</Badge>
                </div>
              </div>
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
            <div className="space-y-2 p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs text-zinc-600">Spike Alert</span>
                </div>
                <Badge variant="outline" className="text-xs">None</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlarmClock className="h-3 w-3 text-amber-500" />
                  <span className="text-xs text-zinc-600">SLA Risk</span>
                </div>
                <Badge variant="secondary" className="text-xs">1</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-3 w-3 text-blue-500" />
                  <span className="text-xs text-zinc-600">Sentiment</span>
                </div>
                <Badge variant="outline" className="text-xs">Positive</Badge>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}