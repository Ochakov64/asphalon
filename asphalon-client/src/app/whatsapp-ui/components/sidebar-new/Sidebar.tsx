import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import SidebarHeader from './header/SidebarHeader';
import Notifications from './notifications/Notifications';
import Search from './search/Search';
import Conversations from './conversations/Conversations';
import StartNewChat from './conversations/StartNewChat';
import { useConversations } from '../../adapters/hooks';

type SidebarProps = {
  allChats: string[];
  selectedRoomId?: string;
};

export default function Sidebar({ allChats, selectedRoomId }: SidebarProps) {
  const navigate = useNavigate();
  const conversations = useConversations(allChats);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter((c) => c.name.toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // ASPHALON: Navigate to create-chat page with the username prefilled
  const handleStartNewChat = useCallback(() => {
    const username = searchQuery.trim();
    if (username) {
      navigate(`/home/create-chat/?userId=${encodeURIComponent(username)}`);
      handleClearSearch();
    }
  }, [searchQuery, navigate, handleClearSearch]);

  // ASPHALON: Full width always - on mobile shown alone, on desktop parent handles sizing
  return (
    <div className="w-full h-full select-none dark:bg-dark_bg_1 md:border-r dark:border-r-dark_border_2 flex flex-col overflow-hidden">
      <SidebarHeader />
      <Notifications />
      <Search
        searchLength={searchQuery.length}
        onSearch={handleSearch}
        onClear={handleClearSearch}
      />
      {/* ASPHALON: Show "Start new chat" option when searching */}
      {searchQuery.trim().length >= 1 && (
        <StartNewChat
          username={searchQuery.trim()}
          onClick={handleStartNewChat}
        />
      )}
      <Conversations
        conversations={filteredConversations}
        activeRoomId={selectedRoomId}
      />
    </div>
  );
}
