import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Plus, 
  Send, 
  Calendar, 
  Users, 
  MessageSquare,
  BarChart3,
  Clock,
  AlertTriangle
} from "lucide-react";
import type { Campaign } from "@shared/schema";

export default function Campaigns() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("all");

  const { data: campaigns, isLoading: campaignsLoading } = useQuery({
    queryKey: ["/api/campaigns"],
    enabled: isAuthenticated,
  });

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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      case 'scheduled':
        return <Badge variant="default" className="bg-blue-500">Scheduled</Badge>;
      case 'running':
        return <Badge variant="default" className="bg-green-500">Running</Badge>;
      case 'completed':
        return <Badge variant="outline">Completed</Badge>;
      case 'paused':
        return <Badge variant="destructive">Paused</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'whatsapp':
        return <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-white" />
        </div>;
      case 'instagram':
        return <div className="w-8 h-8 bg-pink-500 rounded-lg flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-white" />
        </div>;
      case 'sms':
        return <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-white" />
        </div>;
      case 'email':
        return <div className="w-8 h-8 bg-gray-500 rounded-lg flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-white" />
        </div>;
      default:
        return <div className="w-8 h-8 bg-gray-500 rounded-lg flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-white" />
        </div>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <MainLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Campaigns</h1>
            <p className="text-gray-600 dark:text-gray-400">Create and manage marketing campaigns across channels</p>
          </div>
          <Button data-testid="button-create-campaign">
            <Plus className="w-4 h-4 mr-2" />
            Create Campaign
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <Send className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Campaigns</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">3</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Reach</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">12.5K</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Engagement Rate</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">8.7%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Scheduled</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">2</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search campaigns..."
              className="pl-10"
              data-testid="input-search-campaigns"
            />
          </div>
          <Button variant="outline" data-testid="button-filter-campaigns">
            Filter
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList data-testid="tabs-campaign-status">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
            <TabsTrigger value="running">Running</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {/* Campaign List */}
            {campaignsLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="flex items-center space-x-4">
                        <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-2"></div>
                          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : campaigns && campaigns.length > 0 ? (
              <div className="space-y-4">
                {campaigns.map((campaign: Campaign) => (
                  <Card key={campaign.id} className="hover:shadow-md transition-shadow" data-testid={`card-campaign-${campaign.id}`}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          {getChannelIcon(campaign.channel)}
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <CardTitle className="text-lg" data-testid={`text-campaign-name-${campaign.id}`}>
                                {campaign.name}
                              </CardTitle>
                              {getStatusBadge(campaign.status)}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {campaign.channel.charAt(0).toUpperCase() + campaign.channel.slice(1)} Campaign
                              {campaign.scheduledAt && (
                                <span className="ml-2">• Scheduled for {formatDate(campaign.scheduledAt)}</span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" data-testid={`button-view-campaign-${campaign.id}`}>
                            View
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-edit-campaign-${campaign.id}`}>
                            Edit
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Campaign Stats */}
                        <div className="space-y-3">
                          <h4 className="font-medium text-gray-900 dark:text-white">Performance</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Sent:</span>
                              <span className="font-medium" data-testid={`text-sent-count-${campaign.id}`}>{campaign.sentCount}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Delivered:</span>
                              <span className="font-medium" data-testid={`text-delivered-count-${campaign.id}`}>{campaign.deliveredCount}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Read:</span>
                              <span className="font-medium" data-testid={`text-read-count-${campaign.id}`}>{campaign.readCount}</span>
                            </div>
                          </div>
                        </div>

                        {/* Template Preview */}
                        <div className="space-y-3">
                          <h4 className="font-medium text-gray-900 dark:text-white">Template</h4>
                          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3" data-testid={`text-template-${campaign.id}`}>
                              {campaign.template}
                            </p>
                          </div>
                        </div>

                        {/* Compliance Indicators */}
                        <div className="space-y-3">
                          <h4 className="font-medium text-gray-900 dark:text-white">Compliance</h4>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2 text-sm">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-gray-600 dark:text-gray-400">WhatsApp Template Approved</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-gray-600 dark:text-gray-400">DND Compliance</span>
                            </div>
                            {campaign.scheduledAt && new Date(campaign.scheduledAt).getDay() === 0 && (
                              <div className="flex items-center space-x-2 text-sm">
                                <AlertTriangle className="w-3 h-3 text-yellow-500" />
                                <span className="text-yellow-600 dark:text-yellow-400">Festival Schedule Detected</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex items-center justify-between mt-6 pt-4 border-t">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Created {formatDate(campaign.createdAt)}
                        </div>
                        <div className="flex space-x-2">
                          {campaign.status === 'draft' && (
                            <Button size="sm" data-testid={`button-send-campaign-${campaign.id}`}>
                              <Send className="w-4 h-4 mr-1" />
                              Send Now
                            </Button>
                          )}
                          {campaign.status === 'scheduled' && (
                            <Button variant="outline" size="sm" data-testid={`button-edit-schedule-${campaign.id}`}>
                              <Calendar className="w-4 h-4 mr-1" />
                              Edit Schedule
                            </Button>
                          )}
                          {campaign.status === 'running' && (
                            <Button variant="destructive" size="sm" data-testid={`button-pause-campaign-${campaign.id}`}>
                              Pause
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" data-testid={`button-view-analytics-${campaign.id}`}>
                            <BarChart3 className="w-4 h-4 mr-1" />
                            Analytics
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Send className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No campaigns found</h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Create your first campaign to start engaging with customers.
                  </p>
                  <Button className="mt-4" data-testid="button-create-first-campaign">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Campaign
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
