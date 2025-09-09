import { cn } from '@/lib/utils';

interface WorkspaceProps {
  children: React.ReactNode;
  sidebarCollapsed: boolean;
}

export default function Workspace({ children, sidebarCollapsed }: WorkspaceProps) {
  return (
    <div className={cn(
      "flex-1 flex flex-col bg-white min-w-0",
      "transition-all duration-200 ease-in-out"
    )}>
      {children}
    </div>
  );
}