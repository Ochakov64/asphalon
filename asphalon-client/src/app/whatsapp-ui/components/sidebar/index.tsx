import React, { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtomValue, useAtom } from 'jotai';
import {
  SidebarContainer,
  Header,
  HeaderAvatarFallback,
  Actions,
  ActionButton,
  ActionButtonWrapper,
  InviteBadge,
  ContactContainer,
} from './styles';
import SearchField from '../search-field';
import InboxContact from './contacts';
import NotificationBanner from '../notification-banner';
import Icon from '../icons';
import { roomToInbox, Inbox } from '../../adapters/room-to-inbox';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { getDirectRoomAvatarUrl, getRoomAvatarUrl } from '../../../utils/room';
import { roomToUnreadAtom } from '../../../state/room/roomToUnread';
import { useRoomTypingMember } from '../../../hooks/useRoomTypingMembers';
import { factoryRoomIdByActivity } from '../../../utils/sort';
import {
  getHomeRoomPath,
  getHomeCreatePath,
  getInboxInvitesPath,
  getInboxNotificationsPath,
} from '../../../pages/pathUtils';
import { getCanonicalAliasOrRoomId } from '../../../utils/matrix';
import { searchModalAtom } from '../../../state/searchModal';
import { allInvitesAtom } from '../../../state/room-list/inviteList';
import { Settings } from '../../../features/settings';
import { Modal500 } from '../../../components/Modal500';

type WhatsAppSidebarProps = {
  allChats: string[];
  mDirects: Set<string>;
  selectedRoomId?: string;
  onRoomSelect?: (roomId: string) => void;
};

function TypingAwareContact({
  inbox,
  active,
  roomId,
  onClick,
}: {
  inbox: Inbox;
  active: boolean;
  roomId: string;
  onClick: () => void;
}) {
  const mx = useMatrixClient();
  const typingMembers = useRoomTypingMember(roomId).filter(
    (r) => r.userId !== mx.getUserId()
  );
  const isTyping = typingMembers.length > 0;

  return (
    <InboxContact
      inbox={inbox}
      active={active}
      typing={isTyping}
      onClick={onClick}
    />
  );
}

export default function WhatsAppSidebar({
  allChats,
  mDirects,
  selectedRoomId,
}: WhatsAppSidebarProps) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const roomToUnread = useAtomValue(roomToUnreadAtom);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // Search modal
  const [, setSearchOpen] = useAtom(searchModalAtom);

  // Inbox invite count
  const allInvites = useAtomValue(allInvitesAtom);
  const inviteCount = allInvites.length;

  // Settings modal
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sort by most recent activity
  const sortedChats = useMemo(() => {
    return Array.from(allChats).sort(factoryRoomIdByActivity(mx));
  }, [mx, allChats]);

  // Convert rooms to inbox items
  const inboxItems = useMemo(() => {
    return sortedChats
      .map((roomId) => {
        const room = mx.getRoom(roomId);
        if (!room) return null;
        const isDirect = mDirects.has(roomId);
        const avatarUrl = isDirect
          ? getDirectRoomAvatarUrl(mx, room, 96, useAuthentication)
          : getRoomAvatarUrl(mx, room, 96, useAuthentication);
        const unread = roomToUnread.get(roomId);
        return roomToInbox(mx, room, isDirect, avatarUrl, unread);
      })
      .filter(Boolean) as Inbox[];
  }, [sortedChats, mx, mDirects, useAuthentication, roomToUnread]);

  // Filter by search query
  const filteredInbox = useMemo(() => {
    if (!searchQuery.trim()) return inboxItems;
    const q = searchQuery.toLowerCase();
    return inboxItems.filter((item) => item.name.toLowerCase().includes(q));
  }, [inboxItems, searchQuery]);

  const handleRoomClick = useCallback(
    (roomId: string) => {
      navigate(getHomeRoomPath(getCanonicalAliasOrRoomId(mx, roomId)));
    },
    [mx, navigate]
  );

  const handleNewChat = useCallback(() => {
    navigate('/home/create-chat/');
  }, [navigate]);

  const handleNewGroup = useCallback(() => {
    navigate(getHomeCreatePath());
  }, [navigate]);

  const handleSearch = useCallback(() => {
    setSearchOpen(true);
  }, [setSearchOpen]);

  const handleInbox = useCallback(() => {
    const path = inviteCount > 0 ? getInboxInvitesPath() : getInboxNotificationsPath();
    navigate(path);
  }, [navigate, inviteCount]);

  // Get current user's display name initials
  const userId = mx.getUserId();
  const userDisplayName = userId ? mx.getUser(userId)?.displayName || userId : '?';
  const userInitials = userDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <SidebarContainer>
      <Header>
        <HeaderAvatarFallback onClick={() => setSettingsOpen(true)} title="Settings">
          {userInitials}
        </HeaderAvatarFallback>
        <Actions>
          <ActionButton onClick={handleNewChat} title="New Chat">
            <Icon id="chat" />
          </ActionButton>
          <ActionButton onClick={handleNewGroup} title="New Group">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d="M16.5 13c-1.2 0-3.07.34-4.5 1-1.43-.67-3.3-1-4.5-1C5.33 13 1 14.08 1 16.25V19h22v-2.75c0-2.17-4.33-3.25-6.5-3.25zm-4 4.5h-10v-1.25c0-.54 2.56-1.75 5-1.75s5 1.21 5 1.75v1.25zm9 0H14v-1.25c0-.46-.2-.86-.52-1.22.88-.3 1.96-.53 3.02-.53 2.44 0 5 1.21 5 1.75v1.25zM7.5 12c1.93 0 3.5-1.57 3.5-3.5S9.43 5 7.5 5 4 6.57 4 8.5 5.57 12 7.5 12zm0-5.5c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 5.5c1.93 0 3.5-1.57 3.5-3.5S18.43 5 16.5 5 13 6.57 13 8.5s1.57 3.5 3.5 3.5zm0-5.5c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z"/>
            </svg>
          </ActionButton>
          <ActionButton onClick={handleSearch} title="Search">
            <Icon id="search" />
          </ActionButton>
          <ActionButtonWrapper>
            <ActionButton onClick={handleInbox} title="Notifications">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
              </svg>
            </ActionButton>
            {inviteCount > 0 && <InviteBadge>{inviteCount}</InviteBadge>}
          </ActionButtonWrapper>
          <ActionButton onClick={() => setSettingsOpen(true)} title="Settings">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
            </svg>
          </ActionButton>
        </Actions>
      </Header>
      <SearchField value={searchQuery} onChange={setSearchQuery} />
      <NotificationBanner />
      <ContactContainer>
        {filteredInbox.map((inbox) => (
          <TypingAwareContact
            key={inbox.id}
            inbox={inbox}
            active={selectedRoomId === inbox.id}
            roomId={inbox.id}
            onClick={() => handleRoomClick(inbox.id)}
          />
        ))}
        {filteredInbox.length === 0 && searchQuery && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--wa-text-secondary, #8696A0)' }}>
            No chats found
          </div>
        )}
        {filteredInbox.length === 0 && !searchQuery && (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--wa-text-secondary, #8696A0)' }}>
            <div style={{ marginBottom: 12, fontSize: '1.1rem' }}>No chats yet</div>
            <div style={{ fontSize: '0.85rem' }}>
              Start a conversation to get going.
            </div>
          </div>
        )}
      </ContactContainer>
      {settingsOpen && (
        <Modal500 requestClose={() => setSettingsOpen(false)}>
          <Settings requestClose={() => setSettingsOpen(false)} />
        </Modal500>
      )}
    </SidebarContainer>
  );
}
