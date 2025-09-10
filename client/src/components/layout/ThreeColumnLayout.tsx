import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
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

  // Auto-collapse Panel A when conversation is selected
  useEffect(() => {
    if (selectedThreadId && screenSize !== 'mobile') {
      if (!panelACollapsed) {
        setAutoCollapsed(true);
        setPanelACollapsed(true);
      }
    }
  }, [selectedThreadId, screenSize, panelACollapsed]);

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
    setAutoCollapsed(false);
  };

  // Panel width constraints - responsive for better screen fit
  const panelAActualWidth = panelACollapsed ? 64 : Math.max(200, Math.min(280, panelAWidth));
  const panelBActualWidth = Math.max(240, Math.min(360, panelBWidth));

  // For very small screens, use a simplified 2-column layout
  if (screenSize === 'mobile') {
    return (
      <div className="h-full bg-zinc-50 overflow-hidden flex-1">
        <div 
          className="grid h-full"
          style={{
            gridTemplateColumns: selectedThreadId ? `0px 1fr` : `1fr`,
          }}
        >
          {/* Simplified sidebar for mobile */}
          {!selectedThreadId && (
            <PanelB
              width={260}
              selectedThreadId={selectedThreadId}
              onThreadSelect={onThreadSelect}
              activeQueue={activeQueue}
            />
          )}

          {/* Chat workspace takes full width when conversation selected */}
          <PanelC selectedThreadId={selectedThreadId} />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-zinc-50 overflow-hidden flex-1">
      <div 
        className="grid h-full"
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
          onQueueChange={setActiveQueue}
        />

        {/* Panel B - Conversation List */}
        <PanelB
          width={panelBActualWidth}
          selectedThreadId={selectedThreadId}
          onThreadSelect={onThreadSelect}
          activeQueue={activeQueue}
        />

        {/* Panel C - Chat Workspace */}
        <PanelC
          selectedThreadId={selectedThreadId}
        />
      </div>
    </div>
  );
}