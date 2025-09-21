import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Home, Users, Settings } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 dark:bg-neutral-900 p-4" data-testid="not-found-page">
      <Card className="w-full max-w-lg mx-4">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="h-16 w-16 text-orange-500" />
          </div>
          <CardTitle className="text-3xl font-bold text-gray-900 dark:text-white">Page Not Found</CardTitle>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Sorry, we couldn't find the page you're looking for. It might have been moved or doesn't exist.
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <Button 
              asChild 
              className="w-full flex items-center justify-center space-x-2" 
              variant="default"
              data-testid="button-go-dashboard"
            >
              <Link href="/inbox">
                <Home className="w-4 h-4" />
                <span>Go to Dashboard</span>
              </Link>
            </Button>
            
            <div className="grid grid-cols-2 gap-3">
              <Button 
                asChild 
                variant="outline" 
                className="w-full flex items-center justify-center space-x-2"
                data-testid="button-go-customers"
              >
                <Link href="/customers">
                  <Users className="w-4 h-4" />
                  <span>Customers</span>
                </Link>
              </Button>
              
              <Button 
                asChild 
                variant="outline" 
                className="w-full flex items-center justify-center space-x-2"
                data-testid="button-go-settings"
              >
                <Link href="/settings">
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </Link>
              </Button>
            </div>
          </div>
          
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
              Need help? Contact support at{' '}
              <a 
                href="mailto:support@crm360.com" 
                className="text-blue-600 dark:text-blue-400 hover:underline"
                data-testid="link-support-email"
              >
                support@crm360.com
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
