import { Badge } from "@/components/ui/badge";

interface PriorityPillProps {
  priority: 'p0' | 'p1' | 'p2';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export default function PriorityPill({ 
  priority, 
  size = 'md', 
  showLabel = true, 
  className = '',
  ...props 
}: PriorityPillProps) {
  const getPriorityConfig = () => {
    switch (priority) {
      case 'p0':
        return {
          label: 'Urgent',
          color: 'bg-red-500',
          textColor: 'text-red-700',
          bgColor: 'bg-red-50'
        };
      case 'p1':
        return {
          label: 'Important',
          color: 'bg-orange-500',
          textColor: 'text-orange-700',
          bgColor: 'bg-orange-50'
        };
      case 'p2':
        return {
          label: 'Normal',
          color: 'bg-gray-400',
          textColor: 'text-gray-600',
          bgColor: 'bg-gray-50'
        };
      default:
        return {
          label: 'Normal',
          color: 'bg-gray-400',
          textColor: 'text-gray-600',
          bgColor: 'bg-gray-50'
        };
    }
  };

  const config = getPriorityConfig();
  
  const sizeClass = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  }[size];

  if (showLabel) {
    return (
      <div 
        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.bgColor} ${config.textColor} ${className}`}
        title={`Priority: ${config.label}`}
        {...props}
      >
        <span className={`${config.color} ${sizeClass} rounded-full mr-1 flex-shrink-0`}></span>
        {config.label}
      </div>
    );
  }

  return (
    <span 
      className={`${config.color} ${sizeClass} rounded-full ${className}`}
      title={`Priority: ${config.label}`}
      {...props}
    ></span>
  );
}
