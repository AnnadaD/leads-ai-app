import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useWhatsAppStatus } from '@/hooks/useWhatsAppStatus';
import MainLayout from '@/components/layout/MainLayout';
import ThreeColumnLayout from '@/components/layout/ThreeColumnLayout';
import WhatsAppOnboarding from '@/components/whatsapp/WhatsAppOnboarding';

export default function Inbox() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const { isConnected: isWhatsAppConnected, isLoading: whatsAppLoading } = useWhatsAppStatus();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Authentication check
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show WhatsApp onboarding if user is authenticated but WhatsApp is not connected
  useEffect(() => {
    if (isAuthenticated && !whatsAppLoading && !isWhatsAppConnected) {
      setShowOnboarding(true);
    }
  }, [isAuthenticated, whatsAppLoading, isWhatsAppConnected]);

  return (
    <MainLayout>
      {/* WhatsApp Onboarding Banner for users without WhatsApp connected */}
      {isAuthenticated && !whatsAppLoading && !isWhatsAppConnected && (
        <div className="p-4">
          <WhatsAppOnboarding 
            variant="banner" 
            onDismiss={() => setShowOnboarding(false)}
          />
        </div>
      )}
      
      <ThreeColumnLayout 
        selectedThreadId={selectedThreadId}
        onThreadSelect={setSelectedThreadId}
      />
    </MainLayout>
  );
}