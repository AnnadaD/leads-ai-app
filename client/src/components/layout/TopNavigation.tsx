import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  MessageSquare, 
  Search, 
  Brain, 
  Wifi, 
  Moon, 
  Sun, 
  User, 
  Settings,
  LogOut
} from "lucide-react";
import WhatsAppStatusIndicator from "@/components/whatsapp/WhatsAppStatusIndicator";
import { Link } from 'wouter';

interface TopNavigationProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function TopNavigation({ darkMode, onToggleDarkMode }: TopNavigationProps) {
  const { user } = useAuth();
  const [language, setLanguage] = useState('en');
  const [lowBandwidth, setLowBandwidth] = useState(false);

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'U';
  };

  const getLanguageLabel = (lang: string) => {
    switch (lang) {
      case 'hi': return 'हिंदी';
      case 'hi-hi': return 'Hinglish';
      default: return 'English';
    }
  };

  return (
    <header className="bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 px-4 py-3 flex items-center justify-between" data-testid="top-navigation">
      <div className="flex items-center space-x-4">
        {/* Logo */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">CRM360</h1>
        </div>
        
        {/* Global Search */}
        <div className="flex-1 max-w-2xl mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text" 
              placeholder="Search conversations, customers, or ask AI..." 
              className="w-full pl-10 pr-12 py-2 border border-gray-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              data-testid="input-global-search"
            />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <Badge className="bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900">
                <Brain className="w-3 h-3 mr-1" />
                AI
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* WhatsApp Status - Make more prominent */}
        <div className="flex items-center gap-2">
          <WhatsAppStatusIndicator variant="button" />
        </div>
        
        {/* Language Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" data-testid="button-language-selector">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {getLanguageLabel(language)}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setLanguage('en')} data-testid="menu-item-english">
              English
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLanguage('hi')} data-testid="menu-item-hindi">
              हिंदी
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLanguage('hi-hi')} data-testid="menu-item-hinglish">
              Hinglish
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Low Bandwidth Toggle */}
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => setLowBandwidth(!lowBandwidth)}
          className={`${lowBandwidth ? 'text-orange-600 dark:text-orange-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
          title={lowBandwidth ? "Low Bandwidth Mode: On" : "Low Bandwidth Mode: Off"}
          data-testid="button-low-bandwidth"
        >
          <Wifi className="w-4 h-4" />
        </Button>

        {/* Dark Mode Toggle */}
        <Button 
          variant="ghost" 
          size="sm"
          onClick={onToggleDarkMode}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          title="Toggle Dark Mode"
          data-testid="button-dark-mode"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center space-x-3 p-2" data-testid="button-user-menu">
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {getInitials(user?.firstName, user?.lastName)}
                </span>
              </div>
              <div className="text-sm text-left">
                <div className="text-gray-900 dark:text-white font-medium" data-testid="text-user-name">
                  {user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : 'User'}
                </div>
                <div className="text-gray-500 dark:text-gray-400" data-testid="text-user-role">
                  {user?.role || 'Agent'}
                </div>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem data-testid="menu-item-profile">
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/settings'}
              data-testid="menu-item-settings"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/whatsapp-setup'}
              data-testid="menu-item-whatsapp-setup"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              WhatsApp Business
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => window.location.href = '/api/logout'}
              data-testid="menu-item-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
