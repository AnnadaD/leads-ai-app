import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Brain, Globe, Zap } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white dark:from-neutral-900 dark:to-neutral-800">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-primary-500 rounded-xl flex items-center justify-center mr-4">
              <MessageSquare className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">CRM360</h1>
          </div>
          <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-300 mb-4">
            AI-first SMB Messaging CRM for India
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Unify your customer conversations across WhatsApp, Instagram, SMS, and Email. 
            Powered by AI for intelligent triage, sentiment analysis, and multilingual support.
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="text-center">
            <CardHeader>
              <MessageSquare className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <CardTitle className="text-lg">Unified Inbox</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Manage all customer conversations from WhatsApp, Instagram, SMS, and Email in one place.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Brain className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <CardTitle className="text-lg">AI-Powered</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Intelligent triage, sentiment analysis, auto-tagging, and suggested replies powered by AI.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Globe className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <CardTitle className="text-lg">India-Focused</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                UPI payments, GST invoicing, multilingual support (Hindi, English, Hinglish), and local workflows.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Zap className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <CardTitle className="text-lg">Real-time</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Real-time message threading, burst grouping, and instant notifications for seamless customer service.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-primary-500 hover:bg-primary-600 text-white px-8 py-3 text-lg"
            data-testid="button-login"
          >
            Get Started
          </Button>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
            Sign in to access your CRM dashboard
          </p>
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold text-primary-500">50K+</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Messages Processed</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary-500">99.9%</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Uptime</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary-500">3+</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Languages Supported</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary-500">24/7</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">AI Assistant</div>
          </div>
        </div>
      </div>
    </div>
  );
}
