import styled from 'styled-components';

export const Container = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 10px 40px 10px 63px;
  position: relative;

  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: ${({ theme }) => theme.common.scrollbarThumbColor};
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }

  @media (max-width: 1000px) {
    padding: 10px 20px;
  }
`;

export const Background = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0.05;
  pointer-events: none;
  background-color: ${({ theme }) => theme.chatRoom.bg};
`;

export const DateDivider = styled.div`
  display: flex;
  justify-content: center;
  margin: 12px 0;
`;

export const DateBadge = styled.span`
  background-color: ${({ theme }) => theme.common.secondaryColor};
  border-radius: 8px;
  padding: 5px 12px 6px;
  font-size: 0.75rem;
  color: ${({ theme }) => theme.common.textSecondaryColor};
  box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.13);
`;

export const MessageRow = styled.div<{ $sent?: boolean }>`
  display: flex;
  justify-content: ${({ $sent }) => ($sent ? 'flex-end' : 'flex-start')};
  margin-bottom: 2px;
  padding: 0 8px;
`;

export const MessageBubble = styled.div<{ $sent?: boolean; $first?: boolean }>`
  max-width: 65%;
  padding: 6px 7px 8px 9px;
  border-radius: 7.5px;
  position: relative;
  white-space: pre-line;
  word-wrap: break-word;
  font-size: 0.875rem;
  line-height: 1.35;
  box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.13);

  background-color: ${({ $sent, theme }) =>
    $sent ? theme.sentMessage.bgColor : theme.receivedMessage.bgColor};
  color: ${({ $sent, theme }) =>
    $sent ? theme.sentMessage.textColor : theme.receivedMessage.textColor};

  border-top-left-radius: ${({ $sent, $first }) => (!$sent && $first ? '0' : '7.5px')};
  border-top-right-radius: ${({ $sent, $first }) => ($sent && $first ? '0' : '7.5px')};

  @media (max-width: 800px) {
    max-width: 85%;
  }
`;

export const MessageMeta = styled.span<{ $sent?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  float: right;
  margin: 4px 0 -4px 12px;
  font-size: 0.6875rem;
  color: ${({ theme }) => theme.common.subHeadingColor};
  opacity: 0.8;

  svg {
    width: 16px;
    height: 15px;
  }
`;

export const MessageStatusIcon = styled.span<{ $read?: boolean }>`
  display: inline-flex;
  align-items: center;
  color: ${({ $read, theme }) =>
    $read ? theme.common.readIconColor : theme.common.unreadIconColor};
`;

export const EncryptionBanner = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  margin: 10px auto;
  border-radius: 8px;
  background-color: ${({ theme }) => theme.encryptionMessage.bgColor};
  color: ${({ theme }) => theme.encryptionMessage.textColor};
  font-size: 0.75rem;
  max-width: 500px;
  text-align: center;

  svg {
    width: 10px;
    height: 12px;
  }
`;
