import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  TrendingUp, 
  Download,
  Globe,
  Brain,
  Users
} from "lucide-react";

const COLORS = ['hsl(210, 100%, 56%)', 'hsl(150, 100%, 36%)', 'hsl(45, 93%, 56%)', 'hsl(0, 84%, 60%)'];

export default function Analytics() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  const { data: analytics, isLoading: analyticsLoading } = useQuery<{
    totalConversations: number;
    averageResponseTime: number;
    slaCompliance: number;
    sentimentDistribution: { positive: number; neutral: number; negative: number };
    channelDistribution: { whatsapp: number; instagram: number; sms: number; email: number };
    languageDistribution: { en: number; hi: number; hinglish: number };
  }>({
    queryKey: ["/api/analytics"],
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

  // Mock data for charts
  const channelData = analytics ? [
    { name: 'WhatsApp', value: analytics.channelDistribution.whatsapp, color: COLORS[0] },
    { name: 'Instagram', value: analytics.channelDistribution.instagram, color: COLORS[1] },
    { name: 'SMS', value: analytics.channelDistribution.sms, color: COLORS[2] },
    { name: 'Email', value: analytics.channelDistribution.email, color: COLORS[3] },
  ] : [];

  const sentimentData = analytics ? [
    { name: 'Positive', value: analytics.sentimentDistribution.positive, color: '#10b981' },
    { name: 'Neutral', value: analytics.sentimentDistribution.neutral, color: '#f59e0b' },
    { name: 'Negative', value: analytics.sentimentDistribution.negative, color: '#ef4444' },
  ] : [];

  const weeklyData = [
    { name: 'Mon', conversations: 45, resolved: 42 },
    { name: 'Tue', conversations: 52, resolved: 48 },
    { name: 'Wed', conversations: 38, resolved: 35 },
    { name: 'Thu', conversations: 61, resolved: 58 },
    { name: 'Fri', conversations: 55, resolved: 51 },
    { name: 'Sat', conversations: 42, resolved: 39 },
    { name: 'Sun', conversations: 35, resolved: 33 },
  ];

  const responseTimeData = [
    { hour: '00:00', avgTime: 45 },
    { hour: '04:00', avgTime: 52 },
    { hour: '08:00', avgTime: 38 },
    { hour: '12:00', avgTime: 61 },
    { hour: '16:00', avgTime: 55 },
    { hour: '20:00', avgTime: 42 },
  ];

  return (
    <MainLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Analytics Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-400">Insights into your customer service performance</p>
          </div>
          <Button data-testid="button-export-analytics">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        {analyticsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card data-testid="card-total-conversations">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Conversations</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-conversations">
                    {analytics?.totalConversations || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <TrendingUp className="inline h-3 w-3 mr-1" />
                    +12% from last month
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-avg-response-time">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-avg-response-time">
                    {analytics?.averageResponseTime || 0}m
                  </div>
                  <p className="text-xs text-muted-foreground">
                    -8% from last month
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-sla-compliance">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">SLA Compliance</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-sla-compliance">
                    {analytics?.slaCompliance || 0}%
                  </div>
                  <Progress value={analytics?.slaCompliance || 0} className="mt-2" />
                </CardContent>
              </Card>

              <Card data-testid="card-customer-satisfaction">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Customer Satisfaction</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-customer-satisfaction">
                    4.6/5
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <TrendingUp className="inline h-3 w-3 mr-1" />
                    +0.2 from last month
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Channel Distribution */}
              <Card data-testid="chart-channel-distribution">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Globe className="w-5 h-5 mr-2" />
                    Conversations by Channel
                  </CardTitle>
                  <CardDescription>Distribution of conversations across channels</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={channelData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {channelData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Sentiment Analysis */}
              <Card data-testid="chart-sentiment-analysis">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="w-5 h-5 mr-2" />
                    Sentiment Analysis
                  </CardTitle>
                  <CardDescription>AI-powered sentiment distribution</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={sentimentData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill={(entry) => entry.color} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly Conversations */}
              <Card data-testid="chart-weekly-conversations">
                <CardHeader>
                  <CardTitle>Weekly Conversation Volume</CardTitle>
                  <CardDescription>Conversations vs resolved this week</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={weeklyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="conversations" fill="hsl(210, 100%, 56%)" name="Conversations" />
                      <Bar dataKey="resolved" fill="hsl(150, 100%, 36%)" name="Resolved" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Response Time Trend */}
              <Card data-testid="chart-response-time">
                <CardHeader>
                  <CardTitle>Response Time Trend</CardTitle>
                  <CardDescription>Average response time throughout the day</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={responseTimeData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="hour" />
                      <YAxis />
                      <Tooltip />
                      <Line 
                        type="monotone" 
                        dataKey="avgTime" 
                        stroke="hsl(210, 100%, 56%)" 
                        strokeWidth={2}
                        name="Avg Response Time (min)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
