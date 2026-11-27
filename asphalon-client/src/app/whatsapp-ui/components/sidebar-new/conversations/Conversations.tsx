import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMatrixClient } from '../../../../hooks/useMatrixClient';
import { useRoomTypingMember } from '../../../../hooks/useRoomTypingMembers';
import { getHomeRoomPath } from '../../../../pages/pathUtils';
import { getCanonicalAliasOrRoomId } from '../../../../utils/matrix';
// ASPHALON: Import from shared package
import { ConversationDisplay } from '@asphalon/shared';
import Conversation from './Conversation';
import { useTranslation } from '../../../i18n/useTranslation';

function TypingAwareConversation({
  convo,
  isActive,
  onClick,
}: {
  convo: ConversationDisplay;
  isActive: boolean;
  onClick: () => void;
}) {
  const mx = useMatrixClient();
  const typingMembers = useRoomTypingMember(convo._id).filter(
    (r) => r.userId !== mx.getUserId()
  );
  const isTyping = typingMembers.length > 0;

  return (
    <Conversation
      convo={convo}
      isActive={isActive}
      isTyping={isTyping}
      onClick={onClick}
    />
  );
}

type ConversationsProps = {
  conversations: ConversationDisplay[];
  activeRoomId?: string;
};

export default function Conversations({
  conversations,
  activeRoomId,
}: ConversationsProps) {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleRoomClick = (roomId: string) => {
    navigate(getHomeRoomPath(getCanonicalAliasOrRoomId(mx, roomId)));
  };

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar">
      <ul>
        {conversations
          .filter(
            (c) =>
              c.latestMessage ||
              c._id === activeRoomId ||
              c.isGroup
          )
          .map((convo) => (
            <TypingAwareConversation
              key={convo._id}
              convo={convo}
              isActive={activeRoomId === convo._id}
              onClick={() => handleRoomClick(convo._id)}
            />
          ))}
      </ul>
      {conversations.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 dark:text-dark_text_2">
          <p className="text-lg mb-2">{t('conversations.empty')}</p>
          <p className="text-sm">{t('conversations.emptyHint')}</p>
        </div>
      )}
    </div>
  );
}
