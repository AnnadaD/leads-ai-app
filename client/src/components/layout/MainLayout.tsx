import { useState, ReactNode } from "react";
import TopNavigation from "./TopNavigation";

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
      <div className="flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  );
}
