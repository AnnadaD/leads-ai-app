import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Send, 
  Paperclip, 
  LayoutTemplate, 
  CreditCard, 
  FileText,
  Keyboard
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Channel } from "@shared/schema";

interface ComposerProps {
  threadId: string;
  customerId: string;
  channel: Channel;
  onMessageSent: () => void;
}

export default function Composer({ threadId, customerId, channel, onMessageSent }: ComposerProps) {
  const [message, setMessage] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [showTemplates, setShowTemplates] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch quick replies/templates
  const { data: templates = [] } = useQuery({
    queryKey: ["/api/quick-replies", selectedLanguage],
    queryFn: async () => {
      const response = await fetch(`/api/quick-replies?language=${selectedLanguage}`, {
        credentials: 'include',
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(messageData)
      });
      if (!response.ok) throw new Error('Failed to send message');
      return response.json();
    },
    onSuccess: () => {
      setMessage('');
      onMessageSent();
      toast({
        title: "Message sent",
        description: "Your message has been delivered successfully.",
      });
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["/api/threads"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSend = () => {
    if (!message.trim()) return;

    sendMessageMutation.mutate({
      threadId,
      channel,
      from: 'business',
      customerId,
      text: message,
      language: selectedLanguage,
      timestamp: new Date().toISOString(),
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSend();
    }
  };

  const insertTemplate = (template: any) => {
    setMessage(template.template);
    setShowTemplates(false);
  };

  const generateUPILink = () => {
    const upiId = "merchant@upi";
    const amount = "100"; // This would come from context
    const note = "Payment for order";
    
    const upiLink = `upi://pay?pa=${upiId}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    
    setMessage(prev => 
      prev + `\n\nPay using UPI: ${upiLink}\n\nClick the link above to pay securely.`
    );
    
    toast({
      title: "UPI link generated",
      description: "Payment link has been added to your message.",
    });
  };

  const createInvoice = () => {
    // This would open an invoice creation modal in a real implementation
    toast({
      title: "Invoice feature",
      description: "Invoice creation modal would open here.",
    });
  };

  return (
    <div className="border-t border-gray-200 dark:border-neutral-700 p-4" data-testid="message-composer">
      {/* Composer Options */}
      <div className="flex items-center space-x-2 mb-3">
        <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
          <SelectTrigger className="w-32" data-testid="select-language">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="en">English</SelectItem>
            <SelectItem value="hi">हिंदी</SelectItem>
            <SelectItem value="hi-hi">Hinglish</SelectItem>
          </SelectContent>
        </Select>

        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setShowTemplates(!showTemplates)}
          data-testid="button-templates"
        >
          <LayoutTemplate className="w-4 h-4 mr-1" />
          Templates
        </Button>

        <Button 
          variant="outline" 
          size="sm"
          onClick={generateUPILink}
          className="bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/30"
          data-testid="button-upi-link"
        >
          <CreditCard className="w-4 h-4 mr-1" />
          UPI Link
        </Button>

        <Button 
          variant="outline" 
          size="sm"
          onClick={createInvoice}
          className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30"
          data-testid="button-create-invoice"
        >
          <FileText className="w-4 h-4 mr-1" />
          Invoice
        </Button>
      </div>

      {/* Templates Dropdown */}
      {showTemplates && templates.length > 0 && (
        <div className="mb-3 p-2 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
          <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Quick Replies:</div>
          <div className="space-y-1">
            {templates.slice(0, 3).map((template: any) => (
              <Button
                key={template.id}
                variant="ghost"
                size="sm"
                className="w-full justify-start text-left h-auto p-2"
                onClick={() => insertTemplate(template)}
                data-testid={`template-${template.id}`}
              >
                <div>
                  <div className="font-medium text-xs">{template.title}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                    {template.template}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}
      
      {/* Message Input */}
      <div className="flex items-end space-x-3">
        <div className="flex-1">
          <Textarea
            placeholder="Type your message... (supports Hindi, English, Hinglish)" 
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            className="resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-neutral-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
            data-testid="textarea-message"
          />
        </div>
        
        <div className="flex flex-col space-y-2">
          <Button 
            variant="ghost" 
            size="sm"
            className="p-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg"
            title="Attach File"
            data-testid="button-attach-file"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <Button 
            size="sm"
            onClick={handleSend}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="p-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
            title="Send Message"
            data-testid="button-send-message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      {/* Keyboard Shortcuts Hint */}
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
        <span className="flex items-center">
          <Keyboard className="w-3 h-3 mr-1" />
          Cmd+Enter to send • E for quick reply • T to tag
        </span>
        <div className="flex items-center">
          <Badge variant="secondary" className="text-xs flex items-center">
            <span className="w-2 h-2 bg-primary-500 rounded-full mr-1"></span>
            AI suggestions enabled
          </Badge>
        </div>
      </div>
    </div>
  );
}
