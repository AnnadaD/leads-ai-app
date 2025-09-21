import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  Send, 
  Paperclip, 
  LayoutTemplate, 
  ChevronDown,
  ChevronUp,
  Bold,
  Italic,
  Underline,
  X,
  Plus
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Channel } from "@shared/schema";

interface EmailComposerProps {
  threadId: string;
  customerId: string;
  channel: Channel;
  onMessageSent: () => void;
  // Email-specific props
  replyTo?: string;
  subject?: string;
  gmailThreadId?: string;
}

interface UploadedAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  filename: string;
  url: string;
}

export default function EmailComposer({ 
  threadId, 
  customerId, 
  channel, 
  onMessageSent,
  replyTo,
  subject: initialSubject,
  gmailThreadId
}: EmailComposerProps) {
  // Email composition states
  const [to, setTo] = useState(replyTo || '');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [subject, setSubject] = useState(initialSubject || '');
  const [textContent, setTextContent] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [isRichEditor, setIsRichEditor] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Sync internal state when props change (e.g., when reply data is cleared)
  useEffect(() => {
    setTo(replyTo || '');
    setSubject(initialSubject || '');
  }, [replyTo, initialSubject]);

  // Fetch email templates
  const { data: emailTemplates = [] } = useQuery({
    queryKey: ["/api/quick-replies", "email"],
    queryFn: async () => {
      const response = await fetch('/api/quick-replies?language=en&channel=email', {
        credentials: 'include',
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Send email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (emailData: any) => {
      const response = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(emailData)
      });
      if (!response.ok) throw new Error('Failed to send email');
      return response.json();
    },
    onSuccess: () => {
      // Reset form
      setTo(replyTo || '');
      setCc('');
      setBcc('');
      setSubject(initialSubject || '');
      setTextContent('');
      setHtmlContent('');
      setAttachments([]);
      onMessageSent();

      toast({
        title: "Email sent",
        description: "Your email has been delivered successfully.",
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['/api/threads'] });
      queryClient.invalidateQueries({ queryKey: ['threads', threadId, 'messages'] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send email",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSend = () => {
    if (!to.trim() || (!textContent.trim() && !htmlContent.trim())) {
      toast({
        title: "Missing required fields",
        description: "Please enter recipient and message content.",
        variant: "destructive",
      });
      return;
    }

    sendEmailMutation.mutate({
      to: to.split(',').map(email => email.trim()).filter(Boolean),
      cc: cc ? cc.split(',').map(email => email.trim()).filter(Boolean) : undefined,
      bcc: bcc ? bcc.split(',').map(email => email.trim()).filter(Boolean) : undefined,
      subject: subject || '(No Subject)',
      textContent: textContent || undefined,
      htmlContent: isRichEditor ? htmlContent : undefined,
      threadId,
      gmailThreadId,
      attachments: attachments.map(a => ({ name: a.name, filename: a.filename, type: a.type, size: a.size, url: a.url })),
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSend();
    }
  };

  const insertTemplate = (template: any) => {
    if (isRichEditor) {
      setHtmlContent(template.template);
    } else {
      setTextContent(template.template);
    }
    setShowTemplates(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      const form = new FormData();
      Array.from(files).forEach((file) => form.append('files', file));

      const resp = await fetch('/api/files/upload', {
        method: 'POST',
        body: form,
        credentials: 'include',
      });
      if (!resp.ok) throw new Error('Upload failed');
      const data = await resp.json();
      const uploaded: UploadedAttachment[] = (data.files || []).map((f: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: f.name,
        size: f.size,
        type: f.type,
        filename: f.filename,
        url: f.url,
      }));
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Could not upload files',
        variant: 'destructive',
      });
    } finally {
      // Reset input
      e.target.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(att => att.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Simple rich text formatting functions
  const formatText = (command: string) => {
    document.execCommand(command, false);
  };

  return (
    <div className="border-t border-gray-200 dark:border-neutral-700 p-4" data-testid="email-composer">
      {/* Email Header Fields */}
      <div className="space-y-3 mb-4">
        {/* To Field */}
        <div className="flex items-center space-x-3">
          <Label htmlFor="to-field" className="text-sm font-medium w-12 text-right">
            To:
          </Label>
          <Input
            id="to-field"
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="recipient@example.com"
            className="flex-1"
            data-testid="input-to"
          />
        </div>

        {/* Advanced fields (CC/BCC) */}
        <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
          <CollapsibleTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs text-gray-500 hover:text-gray-700"
              data-testid="button-toggle-advanced"
            >
              {showAdvanced ? <ChevronUp className="w-3 h-3 mr-1" /> : <ChevronDown className="w-3 h-3 mr-1" />}
              {showAdvanced ? 'Hide' : 'Show'} CC/BCC
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-3">
            {/* CC Field */}
            <div className="flex items-center space-x-3">
              <Label htmlFor="cc-field" className="text-sm font-medium w-12 text-right">
                CC:
              </Label>
              <Input
                id="cc-field"
                type="email"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="cc@example.com"
                className="flex-1"
                data-testid="input-cc"
              />
            </div>

            {/* BCC Field */}
            <div className="flex items-center space-x-3">
              <Label htmlFor="bcc-field" className="text-sm font-medium w-12 text-right">
                BCC:
              </Label>
              <Input
                id="bcc-field"
                type="email"
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                placeholder="bcc@example.com"
                className="flex-1"
                data-testid="input-bcc"
              />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Subject Field */}
        <div className="flex items-center space-x-3">
          <Label htmlFor="subject-field" className="text-sm font-medium w-12 text-right">
            Subject:
          </Label>
          <Input
            id="subject-field"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject"
            className="flex-1"
            data-testid="input-subject"
          />
        </div>
      </div>

      <Separator className="my-4" />

      {/* Composer Options */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowTemplates(!showTemplates)}
            data-testid="button-email-templates"
          >
            <LayoutTemplate className="w-4 h-4 mr-1" />
            Templates
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsRichEditor(!isRichEditor)}
            data-testid="button-toggle-rich-editor"
          >
            {isRichEditor ? 'Plain Text' : 'Rich Text'}
          </Button>
        </div>

        {/* Rich text formatting tools */}
        {isRichEditor && (
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => formatText('bold')}
              className="p-2"
              data-testid="button-bold"
            >
              <Bold className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => formatText('italic')}
              className="p-2"
              data-testid="button-italic"
            >
              <Italic className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => formatText('underline')}
              className="p-2"
              data-testid="button-underline"
            >
              <Underline className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Email Templates Dropdown */}
      {showTemplates && emailTemplates.length > 0 && (
        <div className="mb-3 p-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border">
          <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Email Templates:</div>
          <div className="space-y-2">
            {emailTemplates.slice(0, 4).map((template: any) => (
              <Button
                key={template.id}
                variant="ghost"
                size="sm"
                className="w-full justify-start text-left h-auto p-2"
                onClick={() => insertTemplate(template)}
                data-testid={`email-template-${template.id}`}
              >
                <div>
                  <div className="font-medium text-xs">{template.title}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                    {template.template}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Message Content */}
      <div className="mb-4">
        {isRichEditor ? (
          <div
            contentEditable
            onInput={(e) => setHtmlContent(e.currentTarget.innerHTML)}
            onKeyDown={handleKeyPress}
            className="min-h-[120px] p-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-neutral-700 text-gray-900 dark:text-white"
            data-testid="editor-html-content"
            style={{ outline: 'none' }}
            suppressContentEditableWarning={true}
          >
            {htmlContent || <span className="text-gray-500">Write your email message...</span>}
          </div>
        ) : (
          <Textarea
            placeholder="Write your email message..."
            rows={6}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            onKeyDown={handleKeyPress}
            className="resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            data-testid="textarea-email-content"
          />
        )}
      </div>

      {/* Attachments */}
      {attachments.length > 0 && (
        <div className="mb-4 p-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border">
          <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Attachments:</div>
          <div className="space-y-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between p-2 bg-white dark:bg-neutral-700 rounded border"
                data-testid={`attachment-${attachment.id}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{attachment.name}</div>
                  <div className="text-xs text-gray-500">{formatFileSize(attachment.size)}</div>
                </div>
                <a
                  href={attachment.url}
                  download={attachment.name}
                  className="text-xs text-primary-600 hover:underline mr-2"
                >
                  Download
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeAttachment(attachment.id)}
                  className="p-1 text-gray-500 hover:text-red-500"
                  data-testid={`button-remove-attachment-${attachment.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button 
            variant="ghost" 
            size="sm"
            className="p-2 text-gray-500 hover:text-gray-700"
            title="Attach Files"
            onClick={() => document.getElementById('file-upload')?.click()}
            data-testid="button-attach-files"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          <input
            id="file-upload"
            type="file"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            data-testid="input-file-upload"
          />
        </div>

        <div className="flex items-center space-x-2">
          <div className="text-xs text-gray-500">
            Cmd+Enter to send
          </div>
          <Button 
            size="sm"
            onClick={handleSend}
            disabled={!to.trim() || (!textContent.trim() && !htmlContent.trim()) || sendEmailMutation.isPending}
            className="px-4"
            data-testid="button-send-email"
          >
            <Send className="w-4 h-4 mr-1" />
            Send Email
          </Button>
        </div>
      </div>
    </div>
  );
}