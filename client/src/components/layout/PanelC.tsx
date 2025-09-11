import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import ChannelIcon from '@/components/common/ChannelIcon';
import { 
  MessageSquare, 
  Phone, 
  Mail, 
  MoreVertical, 
  Send, 
  Sparkles, 
  Copy, 
  CheckCircle, 
  ChevronDown, 
  ChevronUp,
  Brain,
  FileText,
  CreditCard,
  Banknote
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import CustomerDetailsModal from './CustomerDetailsModal';

interface PanelCProps {
  selectedThreadId?: string | null;
}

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

export default function PanelC({ selectedThreadId }: PanelCProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState('');
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Fetch messages for selected thread
  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ['/api/threads', selectedThreadId, 'messages'],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Fetch threads to get the selected one
  const { data: threads } = useQuery<Thread[]>({
    queryKey: ['/api/threads'],
    enabled: isAuthenticated,
  });

  // Fetch customer for selected thread
  const selectedThread = threads?.find(t => t.id === selectedThreadId);
  const { data: customer } = useQuery<Customer>({
    queryKey: ['/api/customers', selectedThread?.customerId],
    enabled: isAuthenticated && !!selectedThread?.customerId,
  });

  // Fetch AI triage for selected thread
  const { data: aiTriage } = useQuery<AiTriage>({
    queryKey: ['/api/threads', selectedThreadId, 'ai-triage'],
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Debounced AI suggestions with caching
  const { data: aiSuggestions, isLoading: aiSuggestionsLoading } = useQuery<AiSuggestion[]>({
    queryKey: ['/api/ai/suggest-replies', selectedThreadId],
    queryFn: async () => {
      // Add small delay to batch rapid conversation switches
      await new Promise(resolve => setTimeout(resolve, 500));
      const response = await fetch('/api/ai/suggest-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ threadId: selectedThreadId, language: 'en' })
      });
      if (!response.ok) throw new Error('Failed to get AI suggestions');
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThreadId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
  });

  // Cached thread summary with longer cache time
  const { data: threadSummary } = useQuery<{ summary: string }>({
    queryKey: ['/api/ai/summarize-thread', selectedThreadId],
    queryFn: async () => {
      const response = await fetch('/api/ai/summarize-thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ threadId: selectedThreadId })
      });
      if (!response.ok) throw new Error('Failed to get thread summary');
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThreadId,
    staleTime: 15 * 60 * 1000, // Cache for 15 minutes (summaries change less frequently)
    gcTime: 30 * 60 * 1000, // Keep in cache for 30 minutes
    refetchOnWindowFocus: false,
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
      const response = await apiRequest('POST', '/api/messages', messageData);
      return response.json();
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
  
  // UPI template insertion handler
  const handleInsertUPITemplate = () => {
    const upiTemplate = `💳 *UPI Payment Link*

UPI ID: merchant@upi
Amount: ₹[AMOUNT]
Note: Payment for Order #[ORDER_ID]

🔗 Pay securely using this UPI link:
upi://pay?pa=merchant@upi&am=[AMOUNT]&cu=INR&tn=Payment%20for%20Order%20[ORDER_ID]

✅ *How to pay:*
1. Click the UPI link above
2. Choose your UPI app (GPay, PhonePe, Paytm, etc.)
3. Enter your UPI PIN to complete payment

For any payment issues, please contact us immediately.`;
    
    const currentText = replyText;
    const newText = currentText ? `${currentText}\n\n${upiTemplate}` : upiTemplate;
    setReplyText(newText);
    
    toast({
      title: "UPI Template Added",
      description: "UPI payment template has been inserted. Please update the amount and order ID.",
    });
  };

  // Removed auto-scroll functionality to let user manually scroll

  const getSLAChipVariant = () => {
    if (!aiTriage) return 'outline';
    if (aiTriage.priority === 'p0') return 'destructive';
    if (aiTriage.priority === 'p1') return 'secondary';
    return 'outline';
  };

  if (!selectedThreadId) {
    return (
      <div className="bg-zinc-50 flex items-center justify-center h-full">
        <div className="text-center">
          <MessageSquare className="h-16 w-16 mx-auto mb-4 text-zinc-300" />
          <h3 className="text-lg font-medium text-zinc-600 mb-2">Select a conversation</h3>
          <p className="text-sm text-zinc-500 max-w-sm">
            Choose a conversation from Panel B to start messaging and view details
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-wrapper bg-zinc-50 h-full mobile-chat-container">
      {/* Chat Header - Fixed (Hidden on mobile to prevent double headers) */}
      <div className="chat-header bg-white border-b border-zinc-200 px-4 py-3 flex-shrink-0 safe-area-top hidden md:block">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="cursor-pointer" 
              onClick={() => setShowCustomerDetails(true)}
              data-testid="button-customer-details"
            >
              <ChannelIcon channel={selectedThread?.channel || 'whatsapp'} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                {customer?.name || 'Unknown Customer'}
              </h2>
              <div className="flex items-center gap-3 text-sm text-zinc-500">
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
            <Badge variant={getSLAChipVariant()}>
              SLA: {aiTriage?.priority?.toUpperCase() || 'OK'}
            </Badge>
            <Badge variant={selectedThread?.priority === 'p0' ? 'destructive' : 'secondary'}>
              {selectedThread?.priority?.toUpperCase()}
            </Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages Area - Scrollable */}
      <div className="chat-messages mobile-chat-messages mobile-scroll">
        {messagesLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : messages && messages.length > 0 ? (
          <div className="space-y-3 max-w-4xl mx-auto">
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
                    "max-w-[65%] rounded-2xl px-4 py-2.5 shadow-sm",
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

      {/* Fixed Footer Area - Contains AI Suggestions, Summary, and Input */}
      <div className="flex flex-col flex-shrink-0">
        {/* AI Suggestions Pills */}
        {aiSuggestions && aiSuggestions.length > 0 && (
          <div className="px-4 py-2 bg-white border-t border-zinc-100">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-zinc-500 font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Suggested:
                </span>
                {aiSuggestions.slice(0, 3).map((suggestion, index) => {
                  const getVariant = () => {
                    if (suggestion.type === 'quick') return 'default';
                    if (suggestion.type === 'empathetic') return 'secondary';
                    return 'outline';
                  };

                  return (
                    <Button
                      key={index}
                      variant={getVariant()}
                      size="sm"
                      className="h-8 rounded-full text-xs"
                      onClick={() => handleAiSuggestionClick(suggestion)}
                      disabled={sendMessageMutation.isPending || aiSuggestionsLoading}
                    >
                      {suggestion.text.slice(0, 40)}
                      {suggestion.text.length > 40 && '...'}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Thread Summary Drawer */}
        {threadSummary && (
          <Collapsible open={summaryExpanded} onOpenChange={setSummaryExpanded}>
            <div className="border-t border-zinc-200 bg-white">
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between p-4 h-auto font-normal"
                  data-testid="button-toggle-summary"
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
                    <p className="text-sm text-zinc-700 mb-4 leading-relaxed">
                      {threadSummary.summary}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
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

        {/* Conversation Summary Button */}
        {selectedThreadId && (
          <div className="px-4 py-2 border-t border-zinc-200 bg-zinc-50">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSummary(!showSummary)}
              className="w-full justify-center h-8 text-xs text-zinc-600 border-zinc-300 hover:bg-zinc-100"
              data-testid="button-conversation-summary"
            >
              <FileText className="h-3 w-3 mr-2" />
              {showSummary ? 'Hide' : 'Show'} Conversation Summary
            </Button>
            
            {showSummary && threadSummary && (
              <div className="mt-3 p-3 bg-white rounded-lg border border-zinc-200 text-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="h-4 w-4 text-blue-500" />
                  <span className="font-medium text-zinc-700">AI Summary</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">{threadSummary.summary}</p>
              </div>
            )}
          </div>
        )}
        
        {/* Composer - Fixed Input Bar */}
        <div className="chat-input mobile-chat-input border-t border-zinc-200 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-3">
            <div className="flex-1">
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message... (supports Hindi, English, Hinglish)"
                className="min-h-[60px] max-h-[100px] resize-none border-zinc-200 focus:border-blue-600 focus:ring-blue-600"
                disabled={sendMessageMutation.isPending}
                data-testid="textarea-message-composer"
              />
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-8 text-xs text-zinc-500">
                    <FileText className="h-3 w-3 mr-1" />
                    Templates
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 text-xs text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100" 
                    onClick={handleInsertUPITemplate}
                    data-testid="button-upi-template"
                  >
                    <Banknote className="h-3 w-3 mr-1" />
                    UPI Link
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 text-xs text-zinc-500">
                    <CreditCard className="h-3 w-3 mr-1" />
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
              className="h-[60px] px-4"
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4 mr-2" />
              Send
            </Button>
          </div>
          </div>
        </div>
      </div>

      {/* Customer Details Modal */}
      <CustomerDetailsModal
        open={showCustomerDetails}
        onClose={() => setShowCustomerDetails(false)}
        customer={customer || null}
        thread={selectedThread || null}
      />
    </div>
  );
}