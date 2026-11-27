import React from 'react';
import {
  Contact,
  AvatarContainer,
  Avatar,
  AvatarFallback,
  Content,
  TopContent,
  BottomContent,
  Name,
  Timestamp,
  LastMessage,
  StatusIcon,
  UnreadBadge,
  PinIcon,
  OnlineDot,
  TypingText,
} from './styles';
import { Inbox, MessageStatus } from '../../../adapters/room-to-inbox';
import Icon from '../../icons';

type InboxContactProps = {
  inbox: Inbox;
  active?: boolean;
  typing?: boolean;
  onClick?: () => void;
};

function MessageStatusIcon({ status }: { status?: MessageStatus }) {
  if (!status) return null;
  if (status === 'READ') {
    return (
      <StatusIcon $read>
        <Icon id="doubleTick" />
      </StatusIcon>
    );
  }
  if (status === 'DELIVERED') {
    return (
      <StatusIcon>
        <Icon id="doubleTick" />
      </StatusIcon>
    );
  }
  return (
    <StatusIcon>
      <Icon id="singleTick" />
    </StatusIcon>
  );
}

function nameInitials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function InboxContact({ inbox, active, typing, onClick }: InboxContactProps) {
  const hasUnread = inbox.notificationsCount != null && inbox.notificationsCount > 0;

  return (
    <Contact $active={active} onClick={onClick}>
      <AvatarContainer>
        {inbox.image ? (
          <Avatar src={inbox.image} alt={inbox.name} />
        ) : (
          <AvatarFallback>{nameInitials(inbox.name)}</AvatarFallback>
        )}
        {inbox.isOnline && <OnlineDot />}
      </AvatarContainer>
      <Content>
        <TopContent>
          <Name>{inbox.name}</Name>
          <Timestamp $unread={hasUnread}>{inbox.timestamp}</Timestamp>
        </TopContent>
        <BottomContent>
          {typing ? (
            <TypingText>typing...</TypingText>
          ) : (
            <LastMessage>
              <MessageStatusIcon status={inbox.messageStatus} />
              {inbox.lastMessage}
            </LastMessage>
          )}
          {hasUnread && <UnreadBadge>{inbox.notificationsCount}</UnreadBadge>}
          {inbox.isPinned && (
            <PinIcon>
              <Icon id="pinned" />
            </PinIcon>
          )}
        </BottomContent>
      </Content>
    </Contact>
  );
}
