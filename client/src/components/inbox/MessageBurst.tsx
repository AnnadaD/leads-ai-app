import MessageBubble from "./MessageBubble";
import type { Message, Customer } from "@shared/schema";

interface MessageBurstProps {
  messages: Message[];
  sender: 'business' | 'customer';
  customer?: Customer;
  onReply?: (replyData: {
    to: string;
    subject: string;
    gmailThreadId?: string;
  }) => void;
}

export default function MessageBurst({ messages, sender, customer, onReply }: MessageBurstProps) {
  if (!messages.length) return null;

  return (
    <div 
      className="message-burst space-y-2" 
      data-testid={`message-burst-${sender}-${messages[0].id}`}
    >
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          message={message}
          customer={customer}
          showAvatar={index === 0} // Only show avatar for first message in burst
          showTimestamp={index === messages.length - 1} // Only show timestamp for last message in burst
          onReply={onReply}
        />
      ))}
    </div>
  );
}
