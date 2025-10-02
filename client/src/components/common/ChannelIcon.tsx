import { WhatsAppIcon, GmailIcon, InstagramIcon } from '@/components/icons/BrandIcons';
import { MessageCircle } from 'lucide-react'; // Keep for default case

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
          IconComponent: WhatsAppIcon,
          iconColor: 'text-white',
          bgColor: 'bg-[#25D366]'
        };
      case 'email': // Gmail
        return {
          label: 'Email',
          IconComponent: GmailIcon,
          iconColor: 'text-white',
          bgColor: 'bg-transparent' // Gmail icon has its own color
        };
      case 'instagram':
        return {
          label: 'Instagram',
          IconComponent: InstagramIcon,
          iconColor: 'text-white',
          // Instagram gradient background
          bgColor: 'bg-gradient-to-r from-purple-500 via-pink-500 to-red-500'
        };
      default:
        return {
          label: 'Unknown',
          IconComponent: MessageCircle,
          iconColor: 'text-white',
        };
    }
  };

  const config = getChannelConfig();
  const { IconComponent, ...restConfig } = config;

  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10'
  }[size];

  const iconSizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  }[size];

  return (
    <div className={`flex items-center gap-2 ${className}`} {...props}>
      <div className={`flex items-center justify-center rounded-full ${restConfig.bgColor} ${sizeClasses}`}>
        <IconComponent className={`${restConfig.iconColor} ${iconSizeClasses}`} />
      </div>
      {showLabel && <span className="text-sm font-medium">{restConfig.label}</span>}
    </div>
  );
}
