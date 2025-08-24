import { Badge } from "@/components/ui/badge";
import { Globe } from "lucide-react";

interface LanguageBadgeProps {
  language: string;
  size?: 'sm' | 'md';
  className?: string;
}

export default function LanguageBadge({ 
  language, 
  size = 'md', 
  className = '',
  ...props 
}: LanguageBadgeProps) {
  const getLanguageLabel = (lang: string) => {
    switch (lang) {
      case 'hi':
        return { label: 'हिंदी', variant: 'default' as const };
      case 'hi-hi':
        return { label: 'Hinglish', variant: 'secondary' as const };
      case 'en':
        return { label: 'English', variant: 'outline' as const };
      default:
        return { label: lang.toUpperCase(), variant: 'outline' as const };
    }
  };

  const { label, variant } = getLanguageLabel(language);
  
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-xs px-2 py-1';

  return (
    <Badge 
      variant={variant}
      className={`inline-flex items-center space-x-1 ${sizeClass} ${className}`}
      title={`Language: ${label}`}
      {...props}
    >
      <Globe className="w-3 h-3" />
      <span>{label}</span>
    </Badge>
  );
}
