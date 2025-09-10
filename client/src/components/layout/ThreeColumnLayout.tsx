import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import PanelA from './PanelA';
import PanelB from './PanelB';
import PanelC from './PanelC';

interface ThreeColumnLayoutProps {
  selectedThreadId?: string | null;
  onThreadSelect?: (threadId: string) => void;
}

export default function ThreeColumnLayout({ selectedThreadId, onThreadSelect }: ThreeColumnLayoutProps) {
  // Panel widths and collapse states
  const [panelAWidth, setPanelAWidth] = useState(() => {
    const saved = localStorage.getItem('panelA-width');
    return saved ? parseInt(saved) : 300;
  });
  
  const [panelBWidth, setPanelBWidth] = useState(() => {
    const saved = localStorage.getItem('panelB-width');
    return saved ? parseInt(saved) : 360;
  });

  const [panelACollapsed, setPanelACollapsed] = useState(() => {
    const saved = localStorage.getItem('panelA-collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  const [autoCollapsed, setAutoCollapsed] = useState(false);

  // Screen size detection
  const [screenSize, setScreenSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1280) {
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

  // Panel width constraints
  const panelAActualWidth = panelACollapsed ? 64 : Math.max(240, Math.min(380, panelAWidth));
  const panelBActualWidth = Math.max(280, Math.min(520, panelBWidth));

  // For very small screens, use a simplified 2-column layout
  if (screenSize === 'mobile') {
    return (
      <div className="h-screen bg-zinc-50 overflow-hidden">
        <div 
          className="grid h-full"
          style={{
            gridTemplateColumns: selectedThreadId ? `0px 1fr` : `280px 1fr`,
          }}
        >
          {/* Simplified sidebar for mobile */}
          {!selectedThreadId && (
            <PanelB
              width={280}
              selectedThreadId={selectedThreadId}
              onThreadSelect={onThreadSelect}
            />
          )}

          {/* Chat workspace takes full width when conversation selected */}
          <PanelC selectedThreadId={selectedThreadId} />
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-zinc-50 overflow-hidden">
      <div 
        className="grid h-full"
        style={{
          gridTemplateColumns: screenSize === 'tablet'
            ? `${panelACollapsed ? 64 : Math.min(280, panelAActualWidth)}px ${Math.min(320, panelBActualWidth)}px 1fr`
            : `${panelAActualWidth}px ${panelBActualWidth}px 1fr`,
        }}
      >
        {/* Panel A - Categories/Queues/Filters */}
        <PanelA
          collapsed={panelACollapsed}
          onToggle={togglePanelA}
          width={panelAActualWidth}
        />

        {/* Panel B - Conversation List */}
        <PanelB
          width={panelBActualWidth}
          selectedThreadId={selectedThreadId}
          onThreadSelect={onThreadSelect}
        />

        {/* Panel C - Chat Workspace */}
        <PanelC
          selectedThreadId={selectedThreadId}
        />
      </div>
    </div>
  );
}