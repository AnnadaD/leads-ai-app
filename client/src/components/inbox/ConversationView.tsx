import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useInboxStore } from "@/store/useInboxStore";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ChannelIcon from "@/components/common/ChannelIcon";
import PriorityPill from "@/components/common/PriorityPill";
import MessageBurst from "./MessageBurst";
import AISidePanel from "./AISidePanel";
import Composer from "./Composer";
import EmailComposer from "./EmailComposer";
import { User, MoreVertical, ChevronUp, ChevronDown } from "lucide-react";
import { formatDistanceToNow } from 'date-fns';
import { groupMessagesByBurst } from "@/lib/utils/burstGrouping";
import { POLLING_INTERVALS } from "@/lib/utils/constants";
import type { Message, Customer } from "@shared/schema";

export default function ConversationView() {
  const { selectedThread } = useInboxStore();
  const { isAuthenticated } = useAuth();
  const [showAIPanel, setShowAIPanel] = useState(true);
  const [replyData, setReplyData] = useState<{
    to?: string;
    subject?: string;
    gmailThreadId?: string;
  } | null>(null);

  // Fetch customer data
  const { data: customer } = useQuery({
    queryKey: ["/api/customers", selectedThread?.customerId],
    queryFn: async () => {
      if (!selectedThread?.customerId) return null;
      const response = await fetch(`/api/customers/${selectedThread.customerId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch customer');
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThread?.customerId,
  });

  // Fetch messages with polling to show real-time updates
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['threads', selectedThread?.id, 'messages'],
    queryFn: async () => {
      if (!selectedThread?.id) return [];
      const response = await fetch(`/api/threads/${selectedThread.id}/messages`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThread?.id,
    refetchInterval: POLLING_INTERVALS.MESSAGES, // Poll every 5 seconds for new messages
    staleTime: 1000, // Consider data stale after 1 second
    refetchOnWindowFocus: true, // Refetch when user returns to tab
  });

  if (!selectedThread) {
    return null;
  }

  const groupedMessages = groupMessagesByBurst(messages);

  const formatSLATime = (lastUpdated: string) => {
    const now = new Date();
    const updated = new Date(lastUpdated);
    const diffHours = Math.floor((now.getTime() - updated.getTime()) / (1000 * 60 * 60));
    
    if (diffHours > 4) return { text: `${diffHours}h overdue`, className: 'text-red-500' };
    if (diffHours > 2) return { text: `${4 - diffHours}h remaining`, className: 'text-yellow-500' };
    return { text: `${4 - diffHours}h ${Math.floor(((4 - diffHours) * 60) % 60)}m`, className: 'text-green-500' };
  };

  const slaInfo = formatSLATime(selectedThread.lastUpdated?.toString() || new Date().toISOString());

  // Handle reply to specific email
  const handleReply = (replyToData: { to: string; subject: string; gmailThreadId?: string }) => {
    setReplyData(replyToData);
  };

  return (
    <div className="flex flex-col h-full min-h-0" data-testid="conversation-view">
      {/* Conversation Header */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            {/* Customer Avatar/Icon */}
            <div className="w-10 h-10 bg-gray-300 dark:bg-neutral-600 rounded-full flex items-center justify-center flex-shrink-0">
              {customer?.name ? (
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="w-5 h-5 text-gray-500" />
              )}
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white" data-testid="conversation-customer-name">
                {customer?.name || 'Unknown Customer'}
              </h3>
              <div className="flex items-center space-x-2">
                {customer?.phone && (
                  <span className="text-sm text-gray-500 dark:text-gray-400" data-testid="conversation-customer-phone">
                    {customer.phone}
                  </span>
                )}
                <div className="w-2 h-2 bg-green-500 rounded-full" title="Online"></div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm"
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg"
              title="Customer Profile"
              data-testid="button-customer-profile"
            >
              <User className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg"
              title="Thread Actions"
              data-testid="button-thread-actions"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Thread Metadata */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <ChannelIcon channel={selectedThread.channel} className="w-4 h-4" />
              <span className="text-gray-600 dark:text-gray-300 capitalize">
                {selectedThread.channel}
              </span>
            </div>
            
            <div className="flex items-center space-x-1">
              <PriorityPill priority={selectedThread.priority || 'p2'} size="sm" />
              <span className="text-gray-600 dark:text-gray-300 capitalize">
                {selectedThread.priority} Priority
              </span>
            </div>
            
            <span className="text-gray-500 dark:text-gray-400" data-testid="thread-id">
              Thread #{selectedThread.id.slice(0, 8)}
            </span>
          </div>
          
          <div className={`font-medium ${slaInfo.className}`} data-testid="conversation-sla">
            SLA: {slaInfo.text}
          </div>
        </div>
      </div>

      {/* Messages Area - Scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4 chat-messages" data-testid="messages-area">
        {messagesLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                  <div className="flex-1">
                    <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-3 mb-2">
                      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
                      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : groupedMessages.length > 0 ? (
          <div data-testid="message-bursts">
            {groupedMessages.map((burst, index) => (
              <MessageBurst
                key={burst.id || index}
                messages={burst.messages}
                sender={burst.sender}
                customer={customer}
                onReply={handleReply}
              />
            ))}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💬</span>
              </div>
              <h3 className="text-lg font-medium mb-2">No messages yet</h3>
              <p className="text-sm">Start the conversation with your customer</p>
            </div>
          </div>
        )}
      </div>

      {/* AI Side Panel Toggle */}
      <div className="border-t border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-900">
        <Button 
          variant="ghost"
          className="w-full p-3 text-left flex items-center justify-between text-sm font-medium text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-neutral-800"
          onClick={() => setShowAIPanel(!showAIPanel)}
          data-testid="button-toggle-ai-panel"
        >
          <span className="flex items-center">
            <span className="w-2 h-2 bg-primary-500 rounded-full mr-2"></span>
            AI Assistant
          </span>
          {showAIPanel ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </Button>
        
        {showAIPanel && (
          <AISidePanel threadId={selectedThread.id} />
        )}
      </div>

      {/* Message Composer */}
      {selectedThread.channel === 'email' ? (
        <EmailComposer 
          threadId={selectedThread.id}
          customerId={selectedThread.customerId}
          channel={selectedThread.channel}
          onMessageSent={() => {
            refetchMessages();
            setReplyData(null); // Clear reply data after sending
          }}
          replyTo={replyData?.to || customer?.email || undefined}
          subject={replyData?.subject || (selectedThread.emailSubject ? `Re: ${selectedThread.emailSubject}` : undefined)}
          gmailThreadId={replyData?.gmailThreadId || selectedThread.gmailThreadId || undefined}
        />
      ) : (
        <Composer 
          threadId={selectedThread.id}
          customerId={selectedThread.customerId}
          channel={selectedThread.channel}
          onMessageSent={refetchMessages}
        />
      )}
    </div>
  );
}
