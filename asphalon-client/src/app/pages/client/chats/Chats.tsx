import React from 'react';
import { useSelectedRoom } from '../../../hooks/router/useSelectedRoom';
import { useAllChats } from './useAllChats';
import { useNavToActivePathMapper } from '../../../hooks/useNavToActivePathMapper';
import Sidebar from '../../../whatsapp-ui/components/sidebar-new/Sidebar';

// ASPHALON: WhatsApp Web-style sidebar
// Renders the new Tailwind-based sidebar with all conversations
export function Chats() {
  useNavToActivePathMapper('home');
  const { allChats } = useAllChats();
  const selectedRoomId = useSelectedRoom();

  return <Sidebar allChats={allChats} selectedRoomId={selectedRoomId} />;
}
