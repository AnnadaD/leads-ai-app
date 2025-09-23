import { useState } from "react";
import { useInboxStore } from "@/store/useInboxStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { 
  Inbox, 
  UserX, 
  AlertTriangle, 
  Clock, 
  Globe, 
  Brain,
  Filter,
  Search,
  X
} from "lucide-react";
import ChannelIcon from "@/components/common/ChannelIcon";

const savedViews = [
  { id: 'all', name: 'All Messages', icon: Inbox, count: 142, active: true },
  { id: 'unassigned', name: 'Unassigned', icon: UserX, count: 23, active: false },
  { id: 'high-priority', name: 'High Priority', icon: AlertTriangle, count: 8, active: false },
  { id: 'sla-risk', name: 'SLA Breach Risk', icon: Clock, count: 5, active: false },
  { id: 'hinglish', name: 'Hinglish', icon: Globe, count: 31, active: false },
];

export default function LeftSidebar() {
  const { filters, setFilters, clearFilters } = useInboxStore();
  const [activeView, setActiveView] = useState('all');

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ [key]: value });
  };

  const removeFilter = (key: string) => {
    const newFilters = { ...filters };
    delete (newFilters as any)[key];
    setFilters(newFilters);
  };

  const activeFilterCount = Object.keys(filters).length;

  return (
    <div className="flex flex-col h-full min-h-0" data-testid="left-sidebar-content">
      {/* Saved Views */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">Queues</h3>
          {activeFilterCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={clearFilters}
              className="text-xs"
              data-testid="button-clear-filters"
            >
              Clear ({activeFilterCount})
            </Button>
          )}
        </div>
        <div className="space-y-1">
          {savedViews.map((view) => (
            <Button
              key={view.id}
              variant="ghost"
              className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-300 ${
                activeView === view.id ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300' : ''
              }`}
              onClick={() => setActiveView(view.id)}
              data-testid={`button-queue-${view.id}`}
            >
              <div className="flex items-center space-x-3">
                <view.icon className="w-4 h-4" />
                <span className="text-sm">{view.name}</span>
              </div>
              <Badge 
                variant={view.count > 20 ? "destructive" : view.count > 10 ? "secondary" : "default"}
                className="ml-2"
                data-testid={`badge-count-${view.id}`}
              >
                {view.count}
              </Badge>
            </Button>
          ))}
        </div>
      </div>

      {/* Active Filters */}
      {activeFilterCount > 0 && (
        <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Active Filters</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(filters).map(([key, value]) => (
              <Badge 
                key={key} 
                variant="secondary" 
                className="flex items-center gap-1"
                data-testid={`filter-chip-${key}`}
              >
                {key}: {value}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 ml-1 hover:bg-transparent"
                  onClick={() => removeFilter(key)}
                  data-testid={`button-remove-filter-${key}`}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">Filters</h3>
          <Filter className="w-4 h-4 text-gray-500" />
        </div>
        
        {/* Channel Filter */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Channel</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'whatsapp', label: 'WhatsApp' },
              { id: 'instagram', label: 'Instagram' },
              { id: 'sms', label: 'SMS' },
              { id: 'email', label: 'Email' }
            ].map((channel) => (
              <Button
                key={channel.id}
                variant="outline"
                size="sm"
                className={`flex items-center justify-center p-2 text-xs ${
                  filters.channel === channel.id 
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300' 
                    : 'border-gray-300 dark:border-neutral-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-700'
                }`}
                onClick={() => 
                  filters.channel === channel.id 
                    ? removeFilter('channel')
                    : handleFilterChange('channel', channel.id)
                }
                data-testid={`button-filter-${channel.id}`}
              >
                <ChannelIcon channel={channel.id} className="w-3 h-3 mr-1" />
                {channel.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Priority Filter */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Priority</label>
          <select 
            className="w-full p-2 border border-gray-300 dark:border-neutral-600 rounded-lg text-sm bg-white dark:bg-neutral-700 text-gray-900 dark:text-white"
            value={filters.priority || ''}
            onChange={(e) => 
              e.target.value 
                ? handleFilterChange('priority', e.target.value)
                : removeFilter('priority')
            }
            data-testid="select-priority-filter"
          >
            <option value="">All Priorities</option>
            <option value="p0">P0 - Critical</option>
            <option value="p1">P1 - High</option>
            <option value="p2">P2 - Normal</option>
          </select>
        </div>

        {/* Language Filter */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Language</label>
          <select 
            className="w-full p-2 border border-gray-300 dark:border-neutral-600 rounded-lg text-sm bg-white dark:bg-neutral-700 text-gray-900 dark:text-white"
            value={filters.language || ''}
            onChange={(e) => 
              e.target.value 
                ? handleFilterChange('language', e.target.value)
                : removeFilter('language')
            }
            data-testid="select-language-filter"
          >
            <option value="">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="hi-hi">Hinglish</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
          <select 
            className="w-full p-2 border border-gray-300 dark:border-neutral-600 rounded-lg text-sm bg-white dark:bg-neutral-700 text-gray-900 dark:text-white"
            value={filters.status || ''}
            onChange={(e) => 
              e.target.value 
                ? handleFilterChange('status', e.target.value)
                : removeFilter('status')
            }
            data-testid="select-status-filter"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="snoozed">Snoozed</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* AI Insights */}
      <div className="p-4 flex-1">
        <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3 flex items-center">
          <Brain className="w-4 h-4 text-primary-500 mr-2" />
          AI Insights
        </h3>
        <div className="space-y-3">
          <Card className="ai-insight-card ai-insight-alert" data-testid="ai-insight-spike">
            <div className="text-xs font-medium text-red-800 dark:text-red-200">Spike Alert</div>
            <div className="text-xs text-red-600 dark:text-red-300 mt-1">45% increase in return requests since morning</div>
          </Card>
          <Card className="ai-insight-card ai-insight-warning" data-testid="ai-insight-sla">
            <div className="text-xs font-medium text-orange-800 dark:text-orange-200">SLA Risk</div>
            <div className="text-xs text-orange-600 dark:text-orange-300 mt-1">5 threads will breach SLA in next 2 hours</div>
          </Card>
          <Card className="ai-insight-card ai-insight-info" data-testid="ai-insight-sentiment">
            <div className="text-xs font-medium text-blue-800 dark:text-blue-200">Sentiment Trend</div>
            <div className="text-xs text-blue-600 dark:text-blue-300 mt-1">Negative sentiment down 12% today</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
