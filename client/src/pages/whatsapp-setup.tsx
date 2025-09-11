import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MessageCircle, CheckCircle, AlertCircle, ExternalLink } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { WhatsappClientConfig } from "@shared/schema";

// Use secure client config type (no sensitive credentials)
type WhatsAppConfig = WhatsappClientConfig;

// Form data interface for submitting credentials (separate from secure API response)
interface WhatsAppFormData {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string;
  verifyToken: string;
  displayPhoneNumber: string;
}

export default function WhatsAppSetup() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState<WhatsAppFormData>({
    accessToken: '',
    phoneNumberId: '',
    businessAccountId: '',
    verifyToken: 'whatsapp-verify-' + Math.random().toString(36).substring(7),
    displayPhoneNumber: ''
  });

  const { data: config, isLoading: configLoading } = useQuery<WhatsAppConfig>({
    queryKey: ['/api/whatsapp/config'],
    enabled: isAuthenticated
  });

  const saveMutation = useMutation({
    mutationFn: async (data: WhatsAppFormData) => {
      const response = await apiRequest('POST', '/api/whatsapp/config', data);
      // SECURITY: Response now only contains safe WhatsappClientConfig, no credentials
      return await response.json() as WhatsAppConfig;
    },
    onSuccess: (safeConfig: WhatsAppConfig) => {
      toast({
        title: "WhatsApp Configuration Saved",
        description: safeConfig.isConnected 
          ? "Your WhatsApp Business account has been configured and connected successfully." 
          : "Configuration saved. Please check your credentials and try again.",
      });
      // Immediately invalidate cache to reflect new config state
      queryClient.invalidateQueries({ queryKey: ['/api/whatsapp/config'] });
      
      // Clear form only on successful connection
      if (safeConfig.isConnected) {
        setFormData({
          accessToken: '',
          phoneNumberId: '',
          businessAccountId: '',
          verifyToken: 'whatsapp-verify-' + Math.random().toString(36).substring(7),
          displayPhoneNumber: ''
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Configuration Failed",
        description: error.message || "Failed to save WhatsApp configuration. Please verify your credentials and try again.",
        variant: "destructive",
      });
    }
  });

  // Note: We no longer pre-populate form fields from the secure API response
  // since sensitive credentials are not returned. Users must re-enter credentials
  // to update configuration.

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const webhookUrl = `${window.location.origin}/api/webhooks/whatsapp`;

  return (
    <MainLayout>
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center space-x-2 mb-6">
          <MessageCircle className="h-8 w-8 text-green-600" />
          <h1 className="text-3xl font-bold text-gray-900">WhatsApp Business Setup</h1>
        </div>

        <div className="grid gap-6">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                {config?.isConnected ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                )}
                <span>Connection Status</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {configLoading ? (
                <div className="text-gray-500" data-testid="status-loading">
                  ⏳ Loading configuration status...
                </div>
              ) : config?.isConnected ? (
                <div className="text-green-700" data-testid="status-connected">
                  ✅ WhatsApp Business is connected and ready to receive messages
                  {config.displayPhoneNumber && (
                    <p className="text-sm text-gray-600 mt-2" data-testid="text-phone-number">
                      Phone Number: {config.displayPhoneNumber}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-orange-700" data-testid="status-not-connected">
                  ⚠️ WhatsApp Business is not configured yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Setup Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Setup Instructions</CardTitle>
              <CardDescription>
                Follow these steps to connect your WhatsApp Business account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">1</div>
                  <div>
                    <p className="font-medium">Create Meta Developer Account</p>
                    <p className="text-sm text-gray-600">Go to <a href="https://developers.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center">
                      Meta for Developers <ExternalLink className="h-3 w-3 ml-1" />
                    </a> and create an app</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">2</div>
                  <div>
                    <p className="font-medium">Add WhatsApp Product</p>
                    <p className="text-sm text-gray-600">Add the WhatsApp Business product to your Meta app</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">3</div>
                  <div>
                    <p className="font-medium">Configure Webhook</p>
                    <p className="text-sm text-gray-600">Use this webhook URL in your Meta app:</p>
                    <code className="block bg-gray-100 p-2 rounded text-xs mt-1 break-all">{webhookUrl}</code>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Configuration Form */}
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>
                Enter your WhatsApp Business API credentials
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="accessToken">Access Token</Label>
                    <Input
                      id="accessToken"
                      data-testid="input-access-token"
                      type="password"
                      value={formData.accessToken}
                      onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                      placeholder="Your WhatsApp Business API access token"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumberId">Phone Number ID</Label>
                    <Input
                      id="phoneNumberId"
                      data-testid="input-phone-number-id"
                      value={formData.phoneNumberId}
                      onChange={(e) => setFormData({ ...formData, phoneNumberId: e.target.value })}
                      placeholder="Phone number ID from Meta"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="businessAccountId">Business Account ID</Label>
                    <Input
                      id="businessAccountId"
                      data-testid="input-business-account-id"
                      value={formData.businessAccountId}
                      onChange={(e) => setFormData({ ...formData, businessAccountId: e.target.value })}
                      placeholder="WhatsApp Business Account ID"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="displayPhoneNumber">Display Phone Number</Label>
                    <Input
                      id="displayPhoneNumber"
                      data-testid="input-display-phone-number"
                      value={formData.displayPhoneNumber}
                      onChange={(e) => setFormData({ ...formData, displayPhoneNumber: e.target.value })}
                      placeholder="+91 98765 43210 (optional)"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="verifyToken">Verify Token</Label>
                  <Input
                    id="verifyToken"
                    data-testid="input-verify-token"
                    value={formData.verifyToken}
                    onChange={(e) => setFormData({ ...formData, verifyToken: e.target.value })}
                    placeholder="Webhook verify token"
                    required
                    className="font-mono"
                  />
                  <p className="text-xs text-gray-500">Use this exact token in your Meta webhook configuration</p>
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    🔒 Your credentials are never sent to your browser and are securely encrypted on our servers. They are only transmitted during setup and API operations.
                  </AlertDescription>
                </Alert>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={saveMutation.isPending}
                  data-testid="button-save-config"
                >
                  {saveMutation.isPending ? 'Saving...' : 'Save Configuration'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}