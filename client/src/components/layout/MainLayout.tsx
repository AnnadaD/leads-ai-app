import { useState, ReactNode } from "react";
import TopNavigation from "./TopNavigation";
import { Mail, Phone, MapPin, ExternalLink } from "lucide-react";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true' || document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-neutral-900 transition-colors duration-200">
      <TopNavigation darkMode={darkMode} onToggleDarkMode={toggleDarkMode} />
       <div className="flex-1 overflow-hidden min-h-0">
        {children}
      </div>
      
      {/* Footer */}
      <footer className="bg-white dark:bg-neutral-800 border-t border-gray-200 dark:border-neutral-700 px-4 py-3 flex-shrink-0" data-testid="app-footer">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-gray-400">
            <a 
              href="mailto:support@crm360.com" 
              className="flex items-center space-x-1 hover:text-gray-900 dark:hover:text-white transition-colors"
              data-testid="footer-email-contact"
              aria-label="Email support"
            >
              <Mail className="w-4 h-4" />
              <span>support@crm360.com</span>
            </a>
            <a 
              href="tel:+918001234567" 
              className="flex items-center space-x-1 hover:text-gray-900 dark:hover:text-white transition-colors"
              data-testid="footer-phone-contact"
              aria-label="Call support"
            >
              <Phone className="w-4 h-4" />
              <span>1800-123-4567</span>
            </a>
            <div className="flex items-center space-x-1">
              <MapPin className="w-4 h-4" />
              <span>Mumbai, India</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
            <span>© 2024 CRM360. All rights reserved.</span>
            <a 
              href="https://crm360.com/privacy" 
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-900 dark:hover:text-white transition-colors flex items-center space-x-1"
              data-testid="link-privacy"
            >
              <span>Privacy Policy</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a 
              href="https://crm360.com/terms" 
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-900 dark:hover:text-white transition-colors flex items-center space-x-1"
              data-testid="link-terms"
            >
              <span>Terms of Service</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
