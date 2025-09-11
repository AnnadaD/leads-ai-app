import { useState } from 'react';
import { Link } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MessageCircle, ArrowRight, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';

interface WhatsAppOnboardingProps {
  onDismiss?: () => void;
  variant?: 'banner' | 'modal' | 'fullscreen';
}

export default function WhatsAppOnboarding({ 
  onDismiss, 
  variant = 'banner' 
}: WhatsAppOnboardingProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed && variant === 'banner') return null;

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  if (variant === 'fullscreen') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white dark:from-neutral-900 dark:to-neutral-800 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full space-y-8">
          {/* Header */}
          <div className="text-center">
            <div className="mx-auto w-20 h-20 bg-green-500 rounded-2xl flex items-center justify-center mb-6">
              <MessageCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Connect Your WhatsApp Business
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Start managing customer conversations on WhatsApp through your CRM
            </p>
          </div>

          {/* Benefits */}
          <div className="grid md:grid-cols-2 gap-4">
            {[
              {
                icon: MessageCircle,
                title: 'Unified Conversations',
                description: 'Manage WhatsApp messages alongside emails in one inbox'
              },
              {
                icon: CheckCircle,
                title: 'Automated Responses',
                description: 'Use AI-powered suggestions and quick replies'
              },
              {
                icon: ArrowRight,
                title: 'Customer Insights',
                description: 'Track customer interactions and sentiment'
              },
              {
                icon: ExternalLink,
                title: 'Business Growth',
                description: 'Convert more leads with professional messaging'
              }
            ].map((benefit, index) => (
              <div key={index} className="flex items-start gap-3 p-4 bg-white dark:bg-neutral-800 rounded-lg border">
                <benefit.icon className="w-5 h-5 text-green-500 mt-0.5" />
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">{benefit.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-4">
            <Link to="/whatsapp-setup">
              <Button 
                size="lg" 
                className="w-full h-12 text-base"
                data-testid="button-setup-whatsapp"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                Set Up WhatsApp Business
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            
            <Button 
              variant="ghost" 
              onClick={handleDismiss}
              className="w-full"
              data-testid="button-skip-whatsapp-setup"
            >
              Skip for now
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
        <MessageCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="flex items-center justify-between">
          <div>
            <span className="font-medium">Connect WhatsApp Business</span>
            <span className="ml-2 text-sm text-green-700 dark:text-green-300">
              Start managing customer conversations on WhatsApp
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/whatsapp-setup">
              <Button size="sm" data-testid="button-setup-whatsapp-banner">
                Set Up
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleDismiss}
              data-testid="button-dismiss-whatsapp-banner"
            >
              ×
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Modal variant
  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <CardTitle>Connect WhatsApp Business</CardTitle>
            <CardDescription>
              Start managing customer conversations on WhatsApp
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You'll need a WhatsApp Business API account to connect your phone number.
          </AlertDescription>
        </Alert>
        
        <div className="flex gap-2">
          <Link to="/whatsapp-setup" className="flex-1">
            <Button className="w-full" data-testid="button-setup-whatsapp-modal">
              Set Up Now
            </Button>
          </Link>
          <Button variant="outline" onClick={handleDismiss} data-testid="button-skip-whatsapp-modal">
            Later
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}