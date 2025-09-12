import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Inbox from "@/pages/inbox";
import Customers from "@/pages/customers";
import Catalog from "@/pages/catalog";
import Analytics from "@/pages/analytics";
import Campaigns from "@/pages/campaigns";
import Settings from "@/pages/settings";
import WhatsAppSetup from "@/pages/whatsapp-setup";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-900">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        // Only show landing page when not authenticated
        <Route component={Landing} />
      ) : (
        // Show protected routes only when authenticated
        <>
          <Route path="/" component={Inbox} />
          <Route path="/inbox" component={Inbox} />
          <Route path="/customers" component={Customers} />
          <Route path="/catalog" component={Catalog} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/campaigns" component={Campaigns} />
          <Route path="/settings" component={Settings} />
          <Route path="/whatsapp-setup" component={WhatsAppSetup} />
          <Route component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
