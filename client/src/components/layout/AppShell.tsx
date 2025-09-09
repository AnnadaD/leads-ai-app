import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';
import Workspace from './Workspace';

interface AppShellProps {
  children?: React.ReactNode;
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
}

export default function AppShell({ children, selectedThreadId, onThreadSelect }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem('sidebar-width');
    return saved ? parseInt(saved) : 320;
  });

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', JSON.stringify(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('sidebar-width', sidebarWidth.toString());
  }, [sidebarWidth]);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="flex h-screen bg-zinc-50">
      <Sidebar
        collapsed={sidebarCollapsed}
        width={sidebarWidth}
        onToggle={toggleSidebar}
        onResize={setSidebarWidth}
        selectedThreadId={selectedThreadId}
        onThreadSelect={onThreadSelect}
      />
      <Workspace sidebarCollapsed={sidebarCollapsed}>
        {children}
      </Workspace>
    </div>
  );
}