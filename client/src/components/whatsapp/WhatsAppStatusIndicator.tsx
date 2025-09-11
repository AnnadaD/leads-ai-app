import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { MessageCircle, CheckCircle, AlertCircle, Settings } from 'lucide-react';
import { useWhatsAppStatus } from '@/hooks/useWhatsAppStatus';

interface WhatsAppStatusIndicatorProps {
  variant?: 'badge' | 'button' | 'compact';
  showSetupButton?: boolean;
}

export default function WhatsAppStatusIndicator({ 
  variant = 'badge', 
  showSetupButton = false 
}: WhatsAppStatusIndicatorProps) {
  const { isConnected, displayPhoneNumber, isLoading } = useWhatsAppStatus();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
        <span className="text-sm text-gray-500">Checking WhatsApp...</span>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-400">
                    {displayPhoneNumber || 'Connected'}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    Not Connected
                  </span>
                </>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            {isConnected 
              ? `WhatsApp Business connected: ${displayPhoneNumber}` 
              : 'WhatsApp Business not connected'
            }
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (variant === 'button') {
    return (
      <Link to="/whatsapp-setup">
        <Button 
          variant={isConnected ? "secondary" : "default"}
          size="sm" 
          className="gap-2"
          data-testid="button-whatsapp-status"
        >
          <MessageCircle className="w-4 h-4" />
          {isConnected ? (
            <>
              <CheckCircle className="w-3 h-3 text-green-500" />
              {displayPhoneNumber || 'Connected'}
            </>
          ) : (
            <>Connect WhatsApp</>
          )}
        </Button>
      </Link>
    );
  }

  // Default badge variant
  return (
    <div className="flex items-center gap-2">
      <Badge 
        variant={isConnected ? "secondary" : "destructive"}
        className={`flex items-center gap-1 ${isConnected 
          ? 'bg-green-50 text-green-700 border-green-200' 
          : 'bg-amber-50 text-amber-700 border-amber-200'
        }`}
        data-testid="badge-whatsapp-status"
      >
        <MessageCircle className="w-3 h-3" />
        {isConnected ? (
          <>
            <CheckCircle className="w-3 h-3" />
            WhatsApp: {displayPhoneNumber || 'Connected'}
          </>
        ) : (
          <>
            <AlertCircle className="w-3 h-3" />
            WhatsApp: Not Connected
          </>
        )}
      </Badge>
      
      {showSetupButton && (
        <Link to="/whatsapp-setup">
          <Button 
            variant="ghost" 
            size="sm"
            data-testid="button-whatsapp-setup"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </Link>
      )}
    </div>
  );
}