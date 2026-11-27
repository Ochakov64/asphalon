import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useConversations } from '../../adapters/hooks';
import { colors } from '../../theme/colors';
import SidebarHeader from './SidebarHeader';
import Notifications from './Notifications';
import Search from './Search';
import Conversations from './Conversations';

type SidebarProps = {
  allChats: string[];
  selectedRoomId?: string;
};

export default function Sidebar({ allChats, selectedRoomId }: SidebarProps) {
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

  return (
    <View style={styles.container}>
      <SidebarHeader />
      <Notifications />
      <Search
        searchLength={searchQuery.length}
        onSearch={handleSearch}
        onClear={handleClearSearch}
      />
      <Conversations
        conversations={filteredConversations}
        activeRoomId={selectedRoomId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark_bg_1,
  },
});
