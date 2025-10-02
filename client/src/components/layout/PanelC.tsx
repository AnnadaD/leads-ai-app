import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import ChannelIcon from "@/components/common/ChannelIcon";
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
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import CustomerDetailsModal from "./CustomerDetailsModal";

interface PanelCProps {
  selectedThreadId?: string | null;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  channel: "whatsapp" | "email";
}

interface Thread {
  id: string;
  customerId: string;
  channel: "whatsapp" | "email";
  subject?: string;
  priority: "p0" | "p1" | "p2";
  status: string;
  unreadCount: number;
  lastUpdated: string;
  customer?: Customer;
}

interface Message {
  id: string;
  threadId: string;
  customerId?: string;
  from: "customer" | "business";
  text?: string;
  timestamp: string;
  channel: "whatsapp" | "email";
}

interface AiTriage {
  sentiment: string;
  priority: string;
  summary: string;
  tags: string[];
  suggestedActions: string[];
}

interface AiSuggestion {
  type: "quick" | "empathetic" | "informative";
  text: string;
}

export default function PanelC({ selectedThreadId }: PanelCProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState("");
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Fetch messages for selected thread
  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["threads", selectedThreadId, "messages"],
    queryFn: async () => {
      if (!selectedThreadId) return [];
      const response = await fetch(
        `/api/threads/${selectedThreadId}/messages`,
        {
          credentials: "include",
        },
      );
      if (!response.ok) throw new Error("Failed to fetch messages");
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Fetch threads to get the selected one
  const { data: threads } = useQuery<Thread[]>({
    queryKey: ["/api/threads"],
    enabled: isAuthenticated,
  });

  // Fetch customer for selected thread
  const selectedThread = threads?.find((t) => t.id === selectedThreadId);
  const { data: customer } = useQuery<Customer>({
    queryKey: ["/api/customers", selectedThread?.customerId],
    queryFn: async () => {
      if (!selectedThread?.customerId) return null;
      const response = await fetch(
        `/api/customers/${selectedThread.customerId}`,
        {
          credentials: "include",
        },
      );
      if (!response.ok) throw new Error("Failed to fetch customer");
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThread?.customerId,
  });

  // Fetch AI triage for selected thread
  const { data: aiTriage } = useQuery<AiTriage>({
    queryKey: ["threads", selectedThreadId, "ai-triage"],
    queryFn: async () => {
      if (!selectedThreadId) return null;
      const response = await fetch(
        `/api/threads/${selectedThreadId}/ai-triage`,
        {
          credentials: "include",
        },
      );
      if (!response.ok) throw new Error("Failed to fetch AI triage");
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThreadId,
  });

  // Debounced AI suggestions with caching
  const { data: aiSuggestions, isLoading: aiSuggestionsLoading } = useQuery<
    AiSuggestion[]
  >({
    queryKey: ["/api/ai/suggest-replies", selectedThreadId, messages?.length],
    queryFn: async () => {
      if (!messages || messages.length === 0) return [];

      // Get the latest customer message to suggest replies for
      const latestCustomerMessage = messages
        .filter((m) => m.from === "customer")
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        )[0];

      if (!latestCustomerMessage?.text) return [];

      // Add small delay to batch rapid conversation switches
      await new Promise((resolve) => setTimeout(resolve, 500));

      const response = await fetch("/api/ai/suggest-replies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          messageText: latestCustomerMessage.text,
          context: {
            customerName: customer?.name,
            channel: selectedThread?.channel,
            priority: aiTriage?.priority,
          },
        }),
      });
      if (!response.ok) throw new Error("Failed to get AI suggestions");
      return response.json();
    },
    enabled:
      isAuthenticated &&
      !!selectedThreadId &&
      !!messages &&
      messages.length > 0,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
  });

  // Cached thread summary with cache invalidation
  const { data: threadSummary, refetch: refetchSummary } = useQuery<{
    summary: string;
  }>({
    queryKey: ["summary", selectedThreadId],
    queryFn: async () => {
      const response = await fetch("/api/ai/summarize-thread", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ threadId: selectedThreadId }),
      });
      if (!response.ok) throw new Error("Failed to get thread summary");
      return response.json();
    },
    enabled: isAuthenticated && !!selectedThreadId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes for faster updates
    gcTime: 15 * 60 * 1000, // Keep in cache for 15 minutes
    refetchOnWindowFocus: false,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: {
      threadId: string;
      customerId: string;
      from: "business";
      text: string;
      channel: "whatsapp" | "email";
    }) => {
      const response = await apiRequest("POST", "/api/messages", messageData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["threads", selectedThreadId, "messages"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/threads"] });
      setReplyText("");
      toast({
        title: "Message sent",
        description: "Your reply has been sent successfully.",
      });
    },
    onError: (error) => {
      console.error("Failed to send message:", error);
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
      from: "business",
      text: replyText.trim(),
      channel: selectedThread.channel,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSendReply();
    } else if (e.key === "Enter" && e.shiftKey) {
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
    const newText = currentText
      ? `${currentText}\n\n${upiTemplate}`
      : upiTemplate;
    setReplyText(newText);

    toast({
      title: "UPI Template Added",
      description:
        "UPI payment template has been inserted. Please update the amount and order ID.",
    });
  };

  // Removed auto-scroll functionality to let user manually scroll

  const getSLAChipVariant = () => {
    if (!aiTriage) return "outline";
    if (aiTriage.priority === "p0") return "destructive";
    if (aiTriage.priority === "p1") return "secondary";
    return "outline";
  };

  if (!selectedThreadId) {
    return (
      <div className="bg-zinc-50 flex items-center justify-center h-full">
        <div className="text-center">
          <MessageSquare className="h-16 w-16 mx-auto mb-4 text-zinc-300" />
          <h3 className="text-lg font-medium text-zinc-600 mb-2">
            Select a conversation
          </h3>
          <p className="text-sm text-zinc-500 max-w-sm">
            Choose a conversation from Panel B to start messaging and view
            details
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-wrapper bg-zinc-50 h-full min-h-0 mobile-chat-container flex flex-col overflow-hidden">
      {/* Chat Header - Fixed (Hidden on mobile to prevent double headers) */}
      <div className="chat-header bg-white border-b border-zinc-200 px-4 py-3 flex-shrink-0 safe-area-top hidden md:block">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="cursor-pointer"
              onClick={() => setShowCustomerDetails(true)}
              data-testid="button-customer-details"
            >
              <ChannelIcon channel={selectedThread?.channel || "whatsapp"} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                {customer?.name || "Unknown Customer"}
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
              SLA: {aiTriage?.priority?.toUpperCase() || "OK"}
            </Badge>
            <Badge
              variant={
                selectedThread?.priority === "p0" ? "destructive" : "secondary"
              }
            >
              {selectedThread?.priority?.toUpperCase()}
            </Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages Area - Scrollable with proper height constraints */}
      <div className="chat-messages mobile-chat-messages mobile-scroll flex-1 min-h-0 max-h-full overflow-y-auto px-4 py-4 scroll-smooth">
        {messagesLoading ? (
          <div className="flex items-center justify-center h-full min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : messages && messages.length > 0 ? (
          <div className="space-y-3 max-w-4xl mx-auto pb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.from === "business" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[70%] sm:max-w-[65%] rounded-2xl px-4 py-2.5 shadow-sm break-words transition-colors duration-200",
                    message.from === "business"
                      ? "bg-blue-600 text-white rounded-br-md message-bubble-business"
                      : "bg-white border border-zinc-200 text-zinc-900 rounded-bl-md message-bubble-customer",
                  )}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap word-wrap break-words">
                    {message.text}
                  </p>
                  <div
                    className={cn(
                      "text-xs mt-2 opacity-70",
                      message.from === "business"
                        ? "text-blue-100"
                        : "text-zinc-500",
                    )}
                  >
                    {formatDistanceToNow(new Date(message.timestamp), {
                      addSuffix: true,
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full min-h-[200px] text-zinc-500">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
              <p className="text-sm">No messages yet</p>
            </div>
          </div>
        )}
      </div>

      {/* Fixed Footer Area - Contains AI Suggestions and Input */}
      <div className="flex flex-col flex-shrink-0 bg-white border-t border-zinc-200">
        {/* AI Suggestions Pills */}
        {aiSuggestions && aiSuggestions.length > 0 && (
          <div className="px-4 py-2 border-b border-zinc-100">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-zinc-500 font-medium flex items-center gap-1 flex-shrink-0">
                  <Sparkles className="h-3 w-3" />
                  Suggested:
                </span>
                <div className="flex gap-2 flex-wrap">
                  {aiSuggestions.slice(0, 3).map((suggestion, index) => {
                    const getVariant = () => {
                      if (suggestion.type === "quick") return "default";
                      if (suggestion.type === "empathetic") return "secondary";
                      return "outline";
                    };

                    return (
                      <Button
                        key={index}
                        variant={getVariant()}
                        size="sm"
                        className="h-7 rounded-full text-xs px-3 whitespace-nowrap"
                        onClick={() => handleAiSuggestionClick(suggestion)}
                        disabled={
                          sendMessageMutation.isPending || aiSuggestionsLoading
                        }
                      >
                        {suggestion.text.slice(0, 35)}
                        {suggestion.text.length > 35 && "..."}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Composer - Fixed Input Bar */}
        <div className="chat-input mobile-chat-input p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message... (supports Hindi, English, Hinglish)"
                  className="min-h-[56px] max-h-[120px] resize-none border-zinc-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg"
                  disabled={sendMessageMutation.isPending}
                  data-testid="textarea-message-composer"
                />
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-zinc-500 px-2"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Templates
                    </Button>
                  </div>
                  <div className="text-xs text-zinc-400 hidden sm:block">
                    Cmd+Enter to send, Shift+Enter for new line
                  </div>
                </div>
              </div>
              <Button
                onClick={handleSendReply}
                disabled={!replyText.trim() || sendMessageMutation.isPending}
                className="h-[56px] px-4 rounded-lg"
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
