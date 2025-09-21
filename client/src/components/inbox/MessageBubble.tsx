import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import EntityChip from "@/components/common/EntityChip";
import { Check, CheckCheck, Download, Play, FileText, Reply } from "lucide-react";
import { format } from 'date-fns';
import DOMPurify from 'dompurify';
import type { Message, Customer } from "@shared/schema";

// Utility function to convert HTML to plain text with better formatting
function htmlToPlainText(html: string): string {
  if (!html) return '';
  
  // First, handle block elements that should become line breaks
  let text = html
    .replace(/<\/?(p|div|br|li|h[1-6]|blockquote)[^>]*>/gi, '\n')  // Block elements to newlines
    .replace(/<\/li>/gi, '\n')                                      // List items end with newlines
    .replace(/<[^>]*>/g, ' ')                                       // Remove remaining HTML tags
    .replace(/&nbsp;/g, ' ')                                        // Replace &nbsp; with space
    .replace(/&amp;/g, '&')                                         // Replace &amp; with &
    .replace(/&lt;/g, '<')                                          // Replace &lt; with <
    .replace(/&gt;/g, '>')                                          // Replace &gt; with >
    .replace(/&quot;/g, '"')                                        // Replace &quot; with "
    .replace(/&#39;/g, "'")                                         // Replace &#39; with '
    .replace(/[ \t]+/g, ' ')                                        // Replace multiple spaces with single space
    .replace(/\n\s*\n/g, '\n')                                      // Replace multiple newlines with single
    .replace(/^\s+|\s+$/g, '');                                     // Remove leading/trailing whitespace
  
  return text;
}

// Function to safely render HTML content for email messages
function renderFormattedContent(message: Message) {
  // For email messages with HTML content, render HTML safely
  if (message.channel === 'email' && (message as any).htmlContent) {
    const sanitizedHtml = DOMPurify.sanitize((message as any).htmlContent, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'span', 'div', 'a', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      ALLOWED_ATTR: ['href', 'target', 'style']
    });
    
    return (
      <div 
        className="email-content"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        style={{
          // Override styles to match message bubble theme
          color: 'inherit',
          fontSize: '0.875rem',
          lineHeight: '1.25rem'
        }}
      />
    );
  }
  
  // For WhatsApp messages or emails without HTML content, use plain text
  return message.text ? htmlToPlainText(message.text) : '';
}

interface MessageBubbleProps {
  message: Message;
  customer?: Customer;
  showAvatar?: boolean;
  showTimestamp?: boolean;
  onReply?: (replyData: {
    to: string;
    subject: string;
    gmailThreadId?: string;
  }) => void;
}

export default function MessageBubble({ 
  message, 
  customer, 
  showAvatar = false, 
  showTimestamp = true,
  onReply
}: MessageBubbleProps) {
  const isFromBusiness = message.from === 'business';
  
  const formatTime = (timestamp: string) => {
    return format(new Date(timestamp), 'h:mm a');
  };

  const renderEmailAttachments = () => {
    if (message.channel !== 'email' || !message.attachments || !Array.isArray(message.attachments) || message.attachments.length === 0) {
      return null;
    }

    return (
      <div className="mb-2 space-y-2" data-testid={`attachments-${message.id}`}>
        {message.attachments.map((attachment: any, index: number) => (
          <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-800 rounded border">
            <FileText className="w-4 h-4 text-gray-500" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" title={attachment.filename}>
                {attachment.filename}
              </p>
              <p className="text-xs text-gray-500">
                {attachment.size ? `${Math.round(attachment.size / 1024)}KB` : 'Unknown size'}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                window.open(`/api/messages/${message.id}/attachments/${attachment.attachmentId}`, '_blank');
              }}
              data-testid={`button-download-attachment-${message.id}-${index}`}
            >
              <Download className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    );
  };

  const renderMediaContent = () => {
    if (!message.media) return null;

    const media = message.media as any;
    
    switch (media.type) {
      case 'image':
        return (
          <div className="mb-2">
            <div className="w-48 h-32 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
              <span className="text-gray-500 text-sm">🖼️ Image</span>
            </div>
            {media.caption && (
              <p className="text-sm mt-2">{media.caption}</p>
            )}
          </div>
        );
        
      case 'audio':
        return (
          <div className="mb-2 flex items-center space-x-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <Button size="sm" variant="ghost">
              <Play className="w-4 h-4" />
            </Button>
            <div className="flex-1">
              <div className="w-32 h-1 bg-gray-300 dark:bg-gray-600 rounded-full">
                <div className="w-8 h-1 bg-primary-500 rounded-full"></div>
              </div>
            </div>
            <span className="text-xs text-gray-500">0:15</span>
            <Badge variant="secondary" className="text-xs">
              Transcript
            </Badge>
          </div>
        );
        
      case 'pdf':
        return (
          <div className="mb-2 flex items-center space-x-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <FileText className="w-6 h-6 text-red-500" />
            <div className="flex-1">
              <p className="text-sm font-medium">Document.pdf</p>
              <p className="text-xs text-gray-500">245 KB</p>
            </div>
            <Button size="sm" variant="ghost">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        );
        
      default:
        return (
          <div className="mb-2 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Unsupported media type: {media.type}
            </span>
          </div>
        );
    }
  };

  const extractEntities = (text?: string) => {
    if (!text) return [];
    
    const entities = [];
    
    // Order ID pattern
    const orderIds = text.match(/#\d+/g);
    if (orderIds) {
      orderIds.forEach(id => {
        entities.push({ type: 'orderId', value: id });
      });
    }
    
    // UPI pattern
    const upiPattern = /\bUPI\b/gi;
    if (upiPattern.test(text)) {
      entities.push({ type: 'payment', value: 'UPI' });
    }
    
    return entities;
  };

  const entities = extractEntities(message.text || undefined);

  const handleReply = () => {
    if (!onReply || message.channel !== 'email') return;
    
    // Extract reply information from the message
    const replyTo = (message as any).emailFrom || customer?.email || '';
    const originalSubject = (message as any).emailSubject || '';
    const subject = originalSubject.startsWith('Re: ') ? originalSubject : `Re: ${originalSubject}`;
    const gmailThreadId = (message as any).gmailThreadId;
    
    onReply({
      to: replyTo,
      subject,
      gmailThreadId
    });
  };

  return (
    <div 
      className={`flex items-start space-x-3 ${isFromBusiness ? 'justify-end' : ''}`}
      data-testid={`message-bubble-${message.id}`}
    >
      {!isFromBusiness && showAvatar && (
        <div className="w-8 h-8 bg-gray-300 dark:bg-neutral-600 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
            {customer?.name?.charAt(0)?.toUpperCase() || 'C'}
          </span>
        </div>
      )}
      
      <div className={`flex-1 ${isFromBusiness ? 'flex justify-end' : ''}`}>
        <div 
          className={`rounded-lg p-3 ${
            message.channel === 'email' ? 'max-w-md' : 'max-w-xs'
          } ${
            isFromBusiness 
              ? 'bg-primary-500 text-white' 
              : 'bg-gray-100 dark:bg-neutral-700'
          }`}
        >
          {/* Email Subject (for email messages) */}
          {message.channel === 'email' && (message as any).emailSubject && (
            <div className={`border-b pb-2 mb-3 ${
              isFromBusiness 
                ? 'border-primary-300' 
                : 'border-gray-300 dark:border-gray-600'
            }`}>
              <div className={`text-xs font-medium ${
                isFromBusiness 
                  ? 'text-primary-100' 
                  : 'text-gray-500 dark:text-gray-400'
              }`}>
                Subject
              </div>
              <div className={`text-sm font-semibold ${
                isFromBusiness 
                  ? 'text-white' 
                  : 'text-gray-900 dark:text-white'
              }`} data-testid={`email-subject-${message.id}`}>
                {(message as any).emailSubject}
              </div>
            </div>
          )}
          
          {renderMediaContent()}
          {renderEmailAttachments()}
          
          {(message.text || (message as any).htmlContent) && (
            <div className={`text-sm ${
              isFromBusiness 
                ? 'text-white' 
                : 'text-gray-900 dark:text-white'
            }`} data-testid={`message-text-${message.id}`}>
              {typeof renderFormattedContent(message) === 'string' ? (
                <p className="whitespace-pre-wrap">{renderFormattedContent(message)}</p>
              ) : (
                renderFormattedContent(message)
              )}
            </div>
          )}
          
          {/* Entity Chips */}
          {entities.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {entities.map((entity, index) => (
                <EntityChip
                  key={index}
                  type={entity.type}
                  value={entity.value}
                  size="sm"
                  data-testid={`entity-chip-${message.id}-${index}`}
                />
              ))}
            </div>
          )}
          
          {/* Message metadata */}
          <div className={`flex items-center justify-between mt-2 ${
            isFromBusiness ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'
          }`}>
            <div className="flex items-center space-x-2">
              {showTimestamp && (
                <div className="text-xs" data-testid={`message-time-${message.id}`}>
                  {formatTime(typeof message.timestamp === 'string' ? message.timestamp : new Date(message.timestamp || new Date()).toISOString())}
                </div>
              )}
              
              {/* Reply button for email messages from customers */}
              {!isFromBusiness && message.channel === 'email' && onReply && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleReply}
                  className="h-6 px-2 text-xs"
                  data-testid={`button-reply-${message.id}`}
                >
                  <Reply className="w-3 h-3 mr-1" />
                  Reply
                </Button>
              )}
            </div>
            
            {isFromBusiness && (
              <div className="flex items-center space-x-1 ml-2">
                {(message.metadata as any)?.delivered ? (
                  <CheckCheck className="w-3 h-3" />
                ) : (
                  <Check className="w-3 h-3" />
                )}
              </div>
            )}
          </div>
          
          {/* Language detection badge */}
          {message.language && message.language !== 'en' && (
            <Badge 
              variant="secondary" 
              className="mt-2 text-xs"
              data-testid={`language-badge-${message.id}`}
            >
              {message.language === 'hi' ? 'हिंदी detected' : 
               message.language === 'hi-hi' ? 'Hinglish detected' : 
               `${message.language} detected`}
            </Badge>
          )}
        </div>
      </div>
      
      {isFromBusiness && showAvatar && (
        <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-medium text-white">A</span>
        </div>
      )}
    </div>
  );
}
