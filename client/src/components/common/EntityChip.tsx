import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart, CreditCard, MapPin, Hash, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface EntityChipProps {
  type: string;
  value: string;
  size?: 'sm' | 'md';
  onClick?: () => void;
  className?: string;
}

export default function EntityChip({ type, value, size = 'md', onClick, className = '', ...props }: EntityChipProps) {
  const { toast } = useToast();

  const getIcon = () => {
    switch (type) {
      case 'orderId':
        return <ShoppingCart className="w-3 h-3 mr-1" />;
      case 'payment':
      case 'upi':
        return <CreditCard className="w-3 h-3 mr-1" />;
      case 'pincode':
        return <MapPin className="w-3 h-3 mr-1" />;
      case 'amount':
        return <span className="mr-1">₹</span>;
      default:
        return <Hash className="w-3 h-3 mr-1" />;
    }
  };

  const getLabel = () => {
    switch (type) {
      case 'orderId':
        return value;
      case 'payment':
      case 'upi':
        return value;
      case 'pincode':
        return `PIN: ${value}`;
      case 'amount':
        return value;
      default:
        return value;
    }
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      // Default action: copy to clipboard
      navigator.clipboard.writeText(value);
      toast({
        title: "Copied to clipboard",
        description: `${getLabel()} has been copied.`,
      });
    }
  };

  return (
    <Button
      variant="ghost"
      size={size === 'sm' ? 'sm' : 'default'}
      className={`entity-chip inline-flex items-center px-2 py-1 rounded text-xs text-primary-700 dark:text-primary-300 cursor-pointer hover:bg-primary-200 dark:hover:bg-primary-800 transition-colors ${className}`}
      onClick={handleClick}
      title={`Click to copy ${getLabel()}`}
      {...props}
    >
      {getIcon()}
      <span className="font-medium">{getLabel()}</span>
      <Copy className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
    </Button>
  );
}
