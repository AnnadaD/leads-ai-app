import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  Mail, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Settings as SettingsIcon,
  Unlink,
  Download,
  User,
  MessageSquare,
  Home,
  ArrowLeft
} from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";

export default function Settings() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);

  // Fetch Gmail configuration
  const { data: gmailConfig, isLoading: gmailConfigLoading } = useQuery({
    queryKey: ["/api/gmail/config"],
    queryFn: async () => {
      const response = await fetch('/api/gmail/config', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch Gmail config');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Gmail sync mutation
  const syncEmailsMutation = useMutation({
    mutationFn: async (options?: { maxResults?: number; syncAll?: boolean }) => {
      const response = await fetch('/api/gmail/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(options || { maxResults: 50 }),
      });
      if (!response.ok) throw new Error('Failed to sync emails');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Emails synced successfully",
        description: `Synced ${data.synced} email threads${data.errors > 0 ? ` with ${data.errors} errors` : ''}.`,
      });
      // Refresh threads after sync
      queryClient.invalidateQueries({ queryKey: ['/api/threads'] });
    },
    onError: (error) => {
      toast({
        title: "Failed to sync emails",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Gmail disconnect mutation
  const disconnectGmailMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/gmail/disconnect', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to disconnect Gmail');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Gmail disconnected",
        description: "Your Gmail account has been disconnected successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/gmail/config'] });
    },
    onError: (error) => {
      toast({
        title: "Failed to disconnect Gmail",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Initiate Gmail connection
  const handleConnectGmail = async () => {
    try {
      setIsConnecting(true);
      const response = await fetch('/api/auth/gmail', {
        credentials: 'include',
      });
      
      if (!response.ok) throw new Error('Failed to get Gmail auth URL');
      
      const { authUrl } = await response.json();
      
      // Open auth URL in new window
      const authWindow = window.open(
        authUrl, 
        'gmail-auth', 
        'width=600,height=600,scrollbars=yes,resizable=yes'
      );

      // Poll for window closure (indicating auth completion)
      const checkClosed = setInterval(() => {
        if (authWindow?.closed) {
          clearInterval(checkClosed);
          setIsConnecting(false);
          // Refresh Gmail config to check if connection was successful
          queryClient.invalidateQueries({ queryKey: ['/api/gmail/config'] });
          
          toast({
            title: "Checking Gmail connection",
            description: "Please wait while we verify your Gmail connection...",
          });
        }
      }, 1000);

    } catch (error) {
      setIsConnecting(false);
      toast({
        title: "Failed to connect Gmail",
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: "destructive",
      });
    }
  };

  const handleSyncEmails = () => {
    syncEmailsMutation.mutate({ maxResults: 50 });
  };

  const handleFullSync = () => {
    syncEmailsMutation.mutate({ maxResults: 200, syncAll: true });
  };

  const handleDisconnectGmail = () => {
    if (confirm('Are you sure you want to disconnect your Gmail account? This will stop email sync and remove stored credentials.')) {
      disconnectGmailMutation.mutate();
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl" data-testid="settings-page">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <SettingsIcon className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
          </div>
          
          {/* Home Navigation */}
          <Button 
            variant="outline" 
            asChild 
            className="flex items-center space-x-2 hover:bg-gray-50 dark:hover:bg-gray-800"
            data-testid="button-home-nav"
          >
            <Link href="/inbox">
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
          </Button>
        </div>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your integrations and CRM preferences
        </p>
      </div>

      <div className="space-y-6">
        {/* Gmail Integration Card */}
        <Card data-testid="gmail-integration-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <span>Gmail Integration</span>
                    {gmailConfigLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-gray-400" />
                    ) : gmailConfig?.isConnected ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-gray-400" />
                    )}
                  </CardTitle>
                  <CardDescription>
                    {gmailConfig?.isConnected 
                      ? `Connected to ${gmailConfig.gmailEmail}`
                      : 'Connect your Gmail account to sync emails'
                    }
                  </CardDescription>
                </div>
              </div>
              
              {gmailConfig?.isConnected && (
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Connected
                </Badge>
              )}
            </div>
          </CardHeader>
          
          <CardContent>
            {gmailConfig?.isConnected ? (
              <div className="space-y-4">
                {/* Connection Details */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Email Account:</span>
                      <p className="text-gray-900 dark:text-white">{gmailConfig.gmailEmail}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Last Sync:</span>
                      <p className="text-gray-900 dark:text-white">
                        {gmailConfig.lastSyncAt 
                          ? formatDistanceToNow(new Date(gmailConfig.lastSyncAt), { addSuffix: true })
                          : 'Never'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sync Actions */}
                <div className="flex flex-wrap gap-3">
                  <Button 
                    onClick={handleSyncEmails}
                    disabled={syncEmailsMutation.isPending}
                    className="flex items-center space-x-2"
                    data-testid="button-sync-emails"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncEmailsMutation.isPending ? 'animate-spin' : ''}`} />
                    <span>Sync Latest Emails</span>
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={handleFullSync}
                    disabled={syncEmailsMutation.isPending}
                    className="flex items-center space-x-2"
                    data-testid="button-full-sync"
                  >
                    <Download className="w-4 h-4" />
                    <span>Full Sync (200 emails)</span>
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={handleDisconnectGmail}
                    disabled={disconnectGmailMutation.isPending}
                    className="flex items-center space-x-2 text-red-600 hover:text-red-700"
                    data-testid="button-disconnect-gmail"
                  >
                    <Unlink className="w-4 h-4" />
                    <span>Disconnect</span>
                  </Button>
                </div>

                {/* Sync Status */}
                {syncEmailsMutation.isPending && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                      <span className="text-sm text-blue-800 dark:text-blue-200">
                        Syncing emails... This may take a few moments.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center py-6">
                  <Mail className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Connect Your Gmail Account
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4 max-w-md mx-auto">
                    Sync your Gmail emails to provide unified customer communication 
                    across WhatsApp and email channels.
                  </p>
                  
                  <Button 
                    onClick={handleConnectGmail}
                    disabled={isConnecting}
                    className="bg-red-600 hover:bg-red-700 text-white"
                    data-testid="button-connect-gmail"
                  >
                    {isConnecting ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4 mr-2" />
                        Connect Gmail
                      </>
                    )}
                  </Button>
                </div>

                {/* Benefits */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                    What you'll get:
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <li className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span>Unified inbox for WhatsApp and email conversations</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span>Rich email composer with attachments and formatting</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span>AI-powered email insights and auto-categorization</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span>Seamless customer conversation threading</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Separator />

        {/* Additional Settings Placeholder */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>Manage your account preferences and notifications</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-center py-6 text-gray-500 dark:text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Additional account settings coming soon...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}