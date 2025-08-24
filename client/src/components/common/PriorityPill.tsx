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
          label: 'Critical',
          color: 'bg-red-500',
          variant: 'destructive' as const,
          dotClass: 'priority-p0'
        };
      case 'p1':
        return {
          label: 'High',
          color: 'bg-yellow-500',
          variant: 'secondary' as const,
          dotClass: 'priority-p1'
        };
      case 'p2':
        return {
          label: 'Normal',
          color: 'bg-green-500',
          variant: 'default' as const,
          dotClass: 'priority-p2'
        };
      default:
        return {
          label: 'Unknown',
          color: 'bg-gray-500',
          variant: 'secondary' as const,
          dotClass: 'bg-gray-500'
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
      <Badge 
        variant={config.variant}
        className={`flex items-center space-x-1 ${className}`}
        title={`Priority: ${config.label}`}
        {...props}
      >
        <span className={`${config.dotClass} ${sizeClass} rounded-full flex-shrink-0`}></span>
        <span className="text-xs">{config.label}</span>
      </Badge>
    );
  }

  return (
    <span 
      className={`${config.dotClass} ${sizeClass} rounded-full ${className}`}
      title={`Priority: ${config.label}`}
      {...props}
    ></span>
  );
}
