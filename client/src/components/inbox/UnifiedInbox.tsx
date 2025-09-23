import { useState, useEffect } from "react";
import { useInboxStore } from "@/store/useInboxStore";
import LeftSidebar from "./LeftSidebar";
import ThreadList from "./ThreadList";
import ConversationView from "./ConversationView";

export default function UnifiedInbox() {
  const { selectedThread, setSelectedThread } = useInboxStore();
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [conversationWidth, setConversationWidth] = useState(500);

  return (
    <div className="flex h-full min-h-0 min-w-0" data-testid="unified-inbox">
      {/* Left Sidebar - Filters & Queues */}
      <div 
        className="bg-white dark:bg-neutral-800 border-r border-gray-200 dark:border-neutral-700 flex flex-col min-h-0"
        style={{ width: `${sidebarWidth}px` }}
        data-testid="left-sidebar"
      >
        <LeftSidebar />
      </div>

      {/* Center Panel - Thread List */}
      <div className="flex-1 bg-white dark:bg-neutral-800 border-r border-gray-200 dark:border-neutral-700 flex flex-col min-w-0 min-h-0" data-testid="thread-list-panel">
        <ThreadList />
      </div>

      {/* Right Panel - Conversation View */}
      <div 
        className="bg-white dark:bg-neutral-800 flex flex-col min-h-0 min-w-0"
        style={{ width: `${conversationWidth}px` }}
        data-testid="conversation-view-panel"
      >
        {selectedThread ? (
          <ConversationView />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💬</span>
              </div>
              <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
              <p className="text-sm">Choose a conversation from the list to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
