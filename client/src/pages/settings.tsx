import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Settings as SettingsIcon, 
  User, 
  Bell, 
  Shield, 
  Zap, 
  Globe, 
  MessageSquare,
  Users,
  Tag,
  Workflow,
  CreditCard,
  HelpCircle,
  ExternalLink,
  Plus,
  Edit2,
  Trash2,
  Info,
  LayoutTemplate
} from "lucide-react";
import { Link } from "wouter";
import WhatsAppStatusIndicator from "@/components/whatsapp/WhatsAppStatusIndicator";
import { useWhatsAppStatus } from "@/hooks/useWhatsAppStatus";

export default function Settings() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const { isConnected: isWhatsAppConnected, displayPhoneNumber, isLoading: whatsAppLoading } = useWhatsAppStatus();
  const [activeTab, setActiveTab] = useState("profile");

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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <MainLayout>
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Settings</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your account and application preferences</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid grid-cols-4 lg:grid-cols-8 w-full" data-testid="tabs-settings">
            <TabsTrigger value="profile" className="flex items-center space-x-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="channels" className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Channels</span>
            </TabsTrigger>
            <TabsTrigger value="teams" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Teams</span>
            </TabsTrigger>
            <TabsTrigger value="automation" className="flex items-center space-x-2">
              <Workflow className="w-4 h-4" />
              <span className="hidden sm:inline">Automation</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center space-x-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center space-x-2">
              <Zap className="w-4 h-4" />
              <span className="hidden sm:inline">AI</span>
            </TabsTrigger>
            <TabsTrigger value="templates" className="flex items-center space-x-2">
              <LayoutTemplate className="w-4 h-4" />
              <span className="hidden sm:inline">Templates</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile" className="space-y-6">
            <Card data-testid="card-profile-settings">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input 
                      id="firstName" 
                      defaultValue={user?.firstName || ""} 
                      data-testid="input-first-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input 
                      id="lastName" 
                      defaultValue={user?.lastName || ""} 
                      data-testid="input-last-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      defaultValue={user?.email || ""} 
                      data-testid="input-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input 
                      id="role" 
                      defaultValue={user?.role || "Agent"} 
                      disabled 
                      data-testid="input-role"
                    />
                  </div>
                </div>
                <Button data-testid="button-save-profile">Save Changes</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Channels Settings */}
          <TabsContent value="channels" className="space-y-6">
            <Card data-testid="card-channel-settings">
              <CardHeader>
                <CardTitle>Connected Channels</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* WhatsApp Business - Dynamic Status */}
                <div className="flex items-center justify-between p-4 border rounded-lg bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-neutral-800">
                  <div className="flex items-center space-x-4">
                    <MessageSquare className="w-8 h-8 text-green-600" />
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">WhatsApp Business</h3>
                      <div className="flex items-center gap-2 mt-1">
                        {whatsAppLoading ? (
                          <Badge variant="secondary">Checking...</Badge>
                        ) : (
                          <WhatsAppStatusIndicator variant="badge" />
                        )}
                        {isWhatsAppConnected && displayPhoneNumber && (
                          <span className="text-sm text-green-700 dark:text-green-400">({displayPhoneNumber})</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Link to="/whatsapp-setup">
                    <Button 
                      variant={isWhatsAppConnected ? "outline" : "default"}
                      className="gap-2"
                      data-testid="button-whatsapp-setup-settings"
                    >
                      {isWhatsAppConnected ? 'Configure' : 'Connect'}
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
                
                {/* Other Channels - Coming Soon */}
                {[
                  { name: 'Email Integration', status: 'coming-soon', icon: '📧', description: 'Gmail, Outlook support' },
                  { name: 'SMS Gateway', status: 'coming-soon', icon: '💬', description: 'Twilio, TextLocal integration' },
                  { name: 'Instagram Direct', status: 'coming-soon', icon: '📷', description: 'Instagram for Business' }
                ].map((channel, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg opacity-60">
                    <div className="flex items-center space-x-4">
                      <span className="text-2xl">{channel.icon}</span>
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">{channel.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{channel.description}</p>
                        <Badge variant="secondary" className="mt-1">
                          Coming Soon
                        </Badge>
                      </div>
                    </div>
                    <Button 
                      variant="ghost"
                      disabled
                      data-testid={`button-${channel.name.toLowerCase().replace(' ', '-')}`}
                    >
                      Coming Soon
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Teams Settings */}
          <TabsContent value="teams" className="space-y-6">
            <Card data-testid="card-team-settings">
              <CardHeader>
                <CardTitle>Team Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  {[
                    { name: 'Rahul Agarwal', email: 'rahul@company.com', role: 'Manager', status: 'active' },
                    { name: 'Priya Singh', email: 'priya@company.com', role: 'Agent', status: 'active' },
                    { name: 'Amit Kumar', email: 'amit@company.com', role: 'Agent', status: 'inactive' }
                  ].map((member, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-medium">{member.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{member.email}</p>
                        <Badge variant="outline">{member.role}</Badge>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
                          {member.status}
                        </Badge>
                        <Button variant="ghost" size="sm" data-testid={`button-edit-member-${index}`}>
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button data-testid="button-invite-member">
                  <Users className="w-4 h-4 mr-2" />
                  Invite Team Member
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Automation Settings */}
          <TabsContent value="automation" className="space-y-6">
            <Card data-testid="card-automation-settings">
              <CardHeader>
                <CardTitle>Automation Rules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  {[
                    { name: 'Auto-assign WhatsApp messages', condition: 'Channel = WhatsApp', action: 'Assign to Team Lead', active: true },
                    { name: 'High priority for VIP customers', condition: 'Customer Label = VIP', action: 'Set Priority P0', active: true },
                    { name: 'Hindi message routing', condition: 'Language = Hindi', action: 'Assign to Hindi Support', active: false }
                  ].map((rule, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-medium">{rule.name}</h3>
                          <Switch 
                            checked={rule.active} 
                            data-testid={`switch-rule-${index}`}
                          />
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          If <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">{rule.condition}</code> then <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">{rule.action}</code>
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" data-testid={`button-edit-rule-${index}`}>
                        Edit
                      </Button>
                    </div>
                  ))}
                </div>
                <Button data-testid="button-create-rule">
                  <Workflow className="w-4 h-4 mr-2" />
                  Create New Rule
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Settings */}
          <TabsContent value="ai" className="space-y-6">
            <Card data-testid="card-ai-settings">
              <CardHeader>
                <CardTitle>AI Assistant Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Auto-Triage Messages</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Automatically analyze and prioritize incoming messages</p>
                    </div>
                    <Switch defaultChecked data-testid="switch-auto-triage" />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Sentiment Analysis</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Detect customer sentiment in real-time</p>
                    </div>
                    <Switch defaultChecked data-testid="switch-sentiment-analysis" />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Suggested Replies</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Show AI-generated reply suggestions</p>
                    </div>
                    <Switch defaultChecked data-testid="switch-suggested-replies" />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Language Detection</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Automatically detect Hindi, English, and Hinglish</p>
                    </div>
                    <Switch defaultChecked data-testid="switch-language-detection" />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Budget Controls</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="monthly-budget">Monthly AI Budget (₹)</Label>
                      <Input 
                        id="monthly-budget" 
                        type="number" 
                        defaultValue="5000" 
                        data-testid="input-monthly-budget"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="per-agent-limit">Per Agent Daily Limit</Label>
                      <Input 
                        id="per-agent-limit" 
                        type="number" 
                        defaultValue="100" 
                        data-testid="input-per-agent-limit"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Settings */}
          <TabsContent value="notifications" className="space-y-6">
            <Card data-testid="card-notification-settings">
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {[
                  { name: 'New Message Alerts', description: 'Get notified when new messages arrive', enabled: true },
                  { name: 'SLA Breach Warnings', description: 'Alert when response times exceed SLA', enabled: true },
                  { name: 'High Priority Messages', description: 'Immediate notifications for P0 messages', enabled: true },
                  { name: 'Daily Summary Reports', description: 'Receive daily performance summaries', enabled: false },
                  { name: 'Customer Satisfaction Scores', description: 'Updates on CSAT ratings', enabled: true }
                ].map((notification, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{notification.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{notification.description}</p>
                    </div>
                    <Switch 
                      defaultChecked={notification.enabled} 
                      data-testid={`switch-notification-${index}`}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Template Management */}
          <TabsContent value="templates" className="space-y-6">
            <Card data-testid="card-template-settings">
              <CardHeader>
                <CardTitle>Quick Reply Templates</CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400">Manage your quick reply templates for faster customer responses</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium">Your Templates</h3>
                  <Button size="sm" data-testid="button-add-template">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Template
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {[
                    { title: 'Welcome Message', template: 'Hello! Thanks for reaching out. How can I help you today?', language: 'en' },
                    { title: 'Order Status', template: 'Hi! I\'ll check your order status right away. Can you please share your order number?', language: 'en' },
                    { title: 'Thank You', template: 'Thank you for your business! We appreciate your trust in us. 🙏', language: 'en' }
                  ].map((template, index) => (
                    <div key={index} className="flex items-start justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm">{template.title}</h4>
                          <Badge variant="outline" className="text-xs">{template.language}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{template.template}</p>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <Button variant="ghost" size="sm" data-testid={`button-edit-template-${index}`}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="sm" data-testid={`button-delete-template-${index}`}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-500 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900 dark:text-blue-100 text-sm mb-1">How to use templates</h4>
                      <p className="text-sm text-blue-800 dark:text-blue-200">Click the Templates button in the message composer to quickly insert these pre-written responses. Templates support multiple languages.</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security" className="space-y-6">
            <Card data-testid="card-security-settings">
              <CardHeader>
                <CardTitle>Security & Privacy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Two-Factor Authentication</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Add an extra layer of security</p>
                    </div>
                    <Button variant="outline" data-testid="button-enable-2fa">Enable</Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Session Management</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Manage active sessions</p>
                    </div>
                    <Button variant="outline" data-testid="button-manage-sessions">Manage</Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Data Export</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Download your data</p>
                    </div>
                    <Button variant="outline" data-testid="button-export-data">Export</Button>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Privacy Controls</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Data Residency</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Data stored in India</p>
                    </div>
                    <Badge variant="default">India</Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">GDPR Compliance</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">European data protection</p>
                    </div>
                    <Badge variant="default">Enabled</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
