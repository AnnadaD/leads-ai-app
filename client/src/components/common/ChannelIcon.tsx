import { Badge } from "@/components/ui/badge";

interface ChannelIconProps {
  channel: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export default function ChannelIcon({ 
  channel, 
  size = 'md', 
  showLabel = false, 
  className = '',
  ...props 
}: ChannelIconProps) {
  const getChannelConfig = () => {
    switch (channel) {
      case 'whatsapp':
        return {
          label: 'WhatsApp',
          bgColor: 'channel-whatsapp',
          icon: '💬',
          textColor: 'text-white'
        };
      case 'instagram':
        return {
          label: 'Instagram',
          bgColor: 'channel-instagram',
          icon: '📷',
          textColor: 'text-white'
        };
      case 'sms':
        return {
          label: 'SMS',
          bgColor: 'channel-sms',
          icon: '💬',
          textColor: 'text-white'
        };
      case 'email':
        return {
          label: 'Email',
          bgColor: 'channel-email',
          icon: '📧',
          textColor: 'text-white'
        };
      default:
        return {
          label: 'Unknown',
          bgColor: 'bg-gray-500',
          icon: '💬',
          textColor: 'text-white'
        };
    }
  };

  const config = getChannelConfig();
  
  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base'
  }[size];

  const iconElement = (
    <div 
      className={`${config.bgColor} ${sizeClasses} ${config.textColor} rounded-lg flex items-center justify-center flex-shrink-0 ${className}`}
      title={config.label}
      {...props}
    >
      <span>{config.icon}</span>
    </div>
  );

  if (showLabel) {
    return (
      <div className="flex items-center space-x-2">
        {iconElement}
        <Badge variant="outline" className="text-xs">
          {config.label}
        </Badge>
      </div>
    );
  }

  return iconElement;
}
