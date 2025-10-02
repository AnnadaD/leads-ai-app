import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Menu, ArrowLeft } from 'lucide-react';
import PanelA from './PanelA';
import PanelB from './PanelB';
import PanelC from './PanelC';

interface ThreeColumnLayoutProps {
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
}

type QueueFilter = 'all' | 'unassigned' | 'high-priority' | 'sla-risk' | 'hinglish';

export default function ThreeColumnLayout({ selectedThreadId, onThreadSelect }: ThreeColumnLayoutProps) {
  // Panel widths and collapse states
  const [panelAWidth, setPanelAWidth] = useState(() => {
    const saved = localStorage.getItem('panelA-width');
    return saved ? parseInt(saved) : 280;
  });

  const [panelBWidth, setPanelBWidth] = useState(() => {
    const saved = localStorage.getItem('panelB-width');
    return saved ? parseInt(saved) : 320;
  });

  const [panelACollapsed, setPanelACollapsed] = useState(() => {
    const saved = localStorage.getItem('panelA-collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  const [autoCollapsed, setAutoCollapsed] = useState(false);
  const [activeQueue, setActiveQueue] = useState<QueueFilter>('all');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');

  // Screen size detection
  const [screenSize, setScreenSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1200) {
        setScreenSize('desktop');
      } else if (width >= 768) {
        setScreenSize('tablet');
      } else {
        setScreenSize('mobile');
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle mobile view changes
  useEffect(() => {
    if (screenSize === 'mobile') {
      if (selectedThreadId) {
        setMobileView('chat');
      } else {
        setMobileView('list');
      }
    }
  }, [selectedThreadId, screenSize]);

  // Auto-collapse Panel A when conversation is selected
  useEffect(() => {
    // Only auto-collapse if user hasn't manually interacted with panel AND it's the first selection
    if (selectedThreadId && screenSize !== 'mobile' && !autoCollapsed) {
      if (!panelACollapsed) {
        setAutoCollapsed(true);
        setPanelACollapsed(true);
      }
    } else if (!selectedThreadId) {
      // Reset auto-collapse state when no thread is selected
      setAutoCollapsed(false);
    }
  }, [selectedThreadId, screenSize, panelACollapsed, autoCollapsed]);

  // Handle back navigation on mobile
  const handleMobileBack = () => {
    if (onThreadSelect) {
      onThreadSelect('');
    }
    setMobileView('list');
  };

  // Toggle mobile sidebar
  const toggleMobileSidebar = () => {
    setMobileSidebarOpen(!mobileSidebarOpen);
  };

  // Persist panel states
  useEffect(() => {
    localStorage.setItem('panelA-width', panelAWidth.toString());
  }, [panelAWidth]);

  useEffect(() => {
    localStorage.setItem('panelB-width', panelBWidth.toString());
  }, [panelBWidth]);

  useEffect(() => {
    localStorage.setItem('panelA-collapsed', JSON.stringify(panelACollapsed));
  }, [panelACollapsed]);

  const togglePanelA = () => {
    setPanelACollapsed(!panelACollapsed);
    setAutoCollapsed(true); // Prevent auto-collapse from re-triggering
  };

  // Panel width constraints - responsive for better screen fit
  const panelAActualWidth = panelACollapsed ? 64 : Math.max(200, Math.min(280, panelAWidth));
  const panelBActualWidth = Math.max(240, Math.min(360, panelBWidth));

  // Mobile-first responsive layout
  if (screenSize === 'mobile') {
    return (
      <div className="h-full bg-zinc-50 overflow-hidden flex-1 flex flex-col min-h-0">
        {/* Mobile Navigation Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-zinc-200 shrink-0 safe-area-top">
          {mobileView === 'chat' && selectedThreadId ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMobileBack}
                className="p-2"
                data-testid="button-back-mobile"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-lg font-semibold text-zinc-900">Chat</h1>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleMobileSidebar}
                className="p-2"
                data-testid="button-menu-mobile"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-lg font-semibold text-zinc-900">Conversations</h1>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleMobileSidebar}
                className="p-2"
                data-testid="button-filters-mobile"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </>
          )}
        </div>

        {/* Mobile Content Area */}
        <div className="flex-1 relative overflow-hidden min-h-0">
          {/* Main Content */}
          <div className="h-full flex flex-col">
            {mobileView === 'list' ? (
              <div className="flex-1 overflow-hidden min-h-0">
                <PanelB
                  width={window.innerWidth}
                  selectedThreadId={selectedThreadId}
                  onThreadSelect={(threadId) => {
                    if (onThreadSelect) onThreadSelect(threadId);
                    setMobileView('chat');
                  }}
                  activeQueue={activeQueue}
                />
              </div>
            ) : (
              <div className="flex-1 overflow-hidden min-h-0">
                <PanelC selectedThreadId={selectedThreadId} />
              </div>
            )}
          </div>

          {/* Mobile Sidebar Sheet */}
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent side="left" className="w-80 p-0">
              <div className="p-4 border-b border-zinc-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Filters & Queues</h2>
                </div>
              </div>
              <div className="flex-1 overflow-hidden min-h-0">
                <PanelA
                  collapsed={false}
                  onToggle={() => {}}
                  width={320}
                  activeQueue={activeQueue}
                  onQueueChange={(queue) => {
                    setActiveQueue(queue as QueueFilter);
                    setMobileSidebarOpen(false);
                  }}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    );
  }

  // Desktop and tablet layout
  return (
    <div className="h-full bg-zinc-50 overflow-hidden flex-1 min-h-0 max-h-screen">
      <div 
        className="grid h-full min-h-0 max-h-full"
        style={{
          gridTemplateColumns: screenSize === 'tablet'
            ? `${panelACollapsed ? 64 : Math.min(240, panelAActualWidth)}px ${Math.min(280, panelBActualWidth)}px 1fr`
            : `${panelAActualWidth}px ${panelBActualWidth}px 1fr`,
        }}
      >
        {/* Panel A - Categories/Queues/Filters */}
        <PanelA
          collapsed={panelACollapsed}
          onToggle={togglePanelA}
          width={panelAActualWidth}
          activeQueue={activeQueue}
          onQueueChange={(queue: string) => setActiveQueue(queue as QueueFilter)}
        />

        {/* Panel B - Conversation List */}
        <PanelB
          width={panelBActualWidth}
          selectedThreadId={selectedThreadId}
          onThreadSelect={onThreadSelect}
          activeQueue={activeQueue}
        />

        {/* Panel C - Chat Workspace */}
        <div className="flex-1 overflow-hidden min-h-0">
          <PanelC
            selectedThreadId={selectedThreadId}
          />
        </div>
      </div>
    </div>
  );
}