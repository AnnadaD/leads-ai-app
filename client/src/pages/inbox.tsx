import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import AppShell from '@/components/layout/AppShell';
import ChannelIcon from '@/components/common/ChannelIcon';
import { MessageSquare, Phone, Mail, Clock, AlertTriangle, Send, Sparkles, RefreshCw, User, Star, Zap, MessageCircle, Tag, TrendingUp, MoreVertical, Copy, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  channel: 'whatsapp' | 'email';
}

interface Thread {
  id: string;
  customerId: string;
  channel: 'whatsapp' | 'email';
  subject?: string;
  priority: 'p0' | 'p1' | 'p2';
  status: string;
  unreadCount: number;
  lastUpdated: string;
  customer?: Customer;
}

interface Message {
  id: string;
  threadId: string;
  customerId?: string;
  from: 'customer' | 'business';
  text?: string;
  timestamp: string;
  channel: 'whatsapp' | 'email';
}

interface AiTriage {
  sentiment: string;
  priority: string;
  summary: string;
  tags: string[];
  suggestedActions: string[];
}

interface AiSuggestion {
  type: 'quick' | 'empathetic' | 'informative';
  text: string;
}

export default function Inbox() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  // Fetch threads
  const { data: threads, isLoading: threadsLoading } = useQuery<Thread[]>({
    queryKey: ['/api/threads'],
    enabled: isAuthenticated,
  });

  // Fetch messages for selected thread
  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ['/api/threads', selectedThreadId, 'messages'],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Fetch customer for selected thread
  const selectedThread = threads?.find(t => t.id === selectedThreadId);
  const { data: customer } = useQuery<Customer>({
    queryKey: ['/api/customers', selectedThread?.customerId],
    enabled: isAuthenticated && !!selectedThread?.customerId,
  });

  // Fetch AI triage for selected thread
  const { data: aiTriage, isLoading: aiTriageLoading } = useQuery<AiTriage>({
    queryKey: ['/api/threads', selectedThreadId, 'ai-triage'],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Fetch AI suggestions
  const { data: aiSuggestions, isLoading: aiSuggestionsLoading } = useQuery<AiSuggestion[]>({
    queryKey: ['/api/ai/suggest-replies', selectedThreadId],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Fetch thread summary
  const { data: threadSummary, isLoading: summaryLoading } = useQuery<{ summary: string }>({
    queryKey: ['/api/ai/summarize-thread', selectedThreadId],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: {
      threadId: string;
      customerId: string;
      from: 'business';
      text: string;
      channel: 'whatsapp' | 'email';
    }) => {
      return apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify(messageData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/threads', selectedThreadId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/threads'] });
      setReplyText('');
      toast({
        title: "Message sent",
        description: "Your reply has been sent successfully.",
      });
    },
    onError: (error) => {
      console.error('Failed to send message:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendReply = async () => {
    if (!selectedThreadId || !replyText.trim() || !selectedThread) {
      return;
    }

    sendMessageMutation.mutate({
      threadId: selectedThreadId,
      customerId: selectedThread.customerId,
      from: 'business',
      text: replyText.trim(),
      channel: selectedThread.channel,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSendReply();
    } else if (e.key === 'Enter' && e.shiftKey) {
      // Allow new line on Shift+Enter
      return;
    }
  };

  const handleAiSuggestionClick = (suggestion: AiSuggestion) => {
    setReplyText(suggestion.text);
  };

  // Auto-select first thread if none selected
  useEffect(() => {
    if (threads && threads.length > 0 && !selectedThreadId) {
      setSelectedThreadId(threads[0].id);
    }
  }, [threads, selectedThreadId]);

  // Authentication check
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <AppShell 
      selectedThreadId={selectedThreadId}
      onThreadSelect={setSelectedThreadId}
    >
      {/* Chat Workspace */}
      {selectedThreadId ? (
        <div className="flex flex-col h-full">
          {/* Chat Header */}
          <div className="sticky top-0 z-10 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-zinc-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ChannelIcon channel={selectedThread?.channel || 'whatsapp'} />
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">
                    {customer?.name || 'Unknown Customer'}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-zinc-500">
                    {customer?.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {customer.phone}
                      </span>
                    )}
                    {customer?.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {customer.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={selectedThread?.priority === 'p0' ? 'destructive' : 'secondary'}>
                  {selectedThread?.priority?.toUpperCase()}
                </Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {messagesLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : messages && messages.length > 0 ? (
              <div className="space-y-4 max-w-4xl">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex",
                      message.from === 'business' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[70%] rounded-2xl px-4 py-3 shadow-sm",
                        message.from === 'business'
                          ? 'bg-blue-600 text-white rounded-br-md'
                          : 'bg-white border border-zinc-200 text-zinc-900 rounded-bl-md'
                      )}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.text}
                      </p>
                      <div className={cn(
                        "text-xs mt-2 opacity-70",
                        message.from === 'business' ? 'text-blue-100' : 'text-zinc-500'
                      )}>
                        {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-zinc-500">
                No messages yet
              </div>
            )}
          </div>

          {/* AI Suggestions Pills */}
          {aiSuggestions && aiSuggestions.length > 0 && (
            <div className="px-6 py-2 border-t border-zinc-100">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-zinc-500 font-medium">Suggested replies:</span>
                {aiSuggestions.slice(0, 3).map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="h-7 rounded-full text-xs bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
                    onClick={() => handleAiSuggestionClick(suggestion)}
                    disabled={sendMessageMutation.isPending}
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    {suggestion.text.slice(0, 50)}...
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Thread Summary Drawer */}
          {threadSummary && (
            <Collapsible open={summaryExpanded} onOpenChange={setSummaryExpanded}>
              <div className="border-t border-zinc-200 bg-zinc-50">
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    className="w-full justify-between p-4 h-auto font-normal"
                  >
                    <div className="flex items-center gap-2">
                      <Brain className="h-4 w-4 text-zinc-500" />
                      <span className="text-sm font-medium text-zinc-700">Thread Summary</span>
                    </div>
                    {summaryExpanded ? (
                      <ChevronUp className="h-4 w-4 text-zinc-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-zinc-500" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="px-4 pb-4">
                  <Card className="shadow-sm">
                    <CardContent className="p-4">
                      <p className="text-sm text-zinc-700 mb-4">
                        {threadSummary.summary}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="h-8">
                          <Copy className="h-3 w-3 mr-1" />
                          Copy Summary
                        </Button>
                        <Button size="sm" className="h-8">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Mark Resolved
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </CollapsibleContent>
              </div>
            </Collapsible>
          )}

          {/* Composer */}
          <div className="border-t border-zinc-200 p-4 bg-white">
            <div className="flex gap-3">
              <div className="flex-1">
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message... (supports Hindi, English, Hinglish)"
                  className="min-h-[80px] max-h-[200px] resize-none border-zinc-200 focus:border-blue-600 focus:ring-blue-600"
                  disabled={sendMessageMutation.isPending}
                />
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-zinc-500">
                      Templates
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-zinc-500">
                      UPI Link
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-zinc-500">
                      Invoice
                    </Button>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Cmd+Enter to send, Shift+Enter for new line
                  </div>
                </div>
              </div>
              <Button
                onClick={handleSendReply}
                disabled={!replyText.trim() || sendMessageMutation.isPending}
                className="h-[80px] px-6"
              >
                <Send className="h-4 w-4 mr-2" />
                Send
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full text-zinc-500">
          <div className="text-center">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-zinc-300" />
            <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
            <p className="text-sm">Choose a conversation from the sidebar to start messaging</p>
          </div>
        </div>
      )}
    </AppShell>
  );
}
