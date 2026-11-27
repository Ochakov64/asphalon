import styled, { css } from 'styled-components';

export const Contact = styled.div<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  height: 72px;
  padding: 0 10px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.sidebar.hoverBg};
  }

  ${({ $active, theme }) =>
    $active &&
    css`
      background-color: ${theme.sidebar.activeBg};
    `}

  &::after {
    content: '';
    position: absolute;
    bottom: 0;
    right: 0;
    left: 64px;
    height: 1px;
    background-color: ${({ theme }) => theme.common.borderColor};
  }
`;

export const AvatarContainer = styled.div`
  position: relative;
  flex-shrink: 0;
`;

export const Avatar = styled.img`
  width: 49px;
  height: 49px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
`;

export const AvatarFallback = styled.div`
  width: 49px;
  height: 49px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.common.secondaryColor};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: ${({ theme }) => theme.common.subHeadingColor};
  font-size: 1.1rem;
  font-weight: 500;
`;

export const Content = styled.div`
  flex: 1;
  overflow: hidden;
  margin-left: 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
`;

export const TopContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export const BottomContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 2px;
`;

export const Name = styled.span`
  font-size: 1rem;
  font-weight: 600;
  color: ${({ theme }) => theme.common.mainHeadingColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const Timestamp = styled.span<{ $unread?: boolean }>`
  font-size: 0.75rem;
  color: ${({ $unread, theme }) =>
    $unread ? theme.common.tertiaryColor : theme.common.textSecondaryColor};
  white-space: nowrap;
  flex-shrink: 0;
  margin-left: 6px;
`;

export const LastMessage = styled.span`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.common.subHeadingColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
`;

export const StatusIcon = styled.span<{ $read?: boolean }>`
  display: inline-flex;
  align-items: center;
  margin-right: 3px;
  color: ${({ $read, theme }) =>
    $read ? theme.common.readIconColor : theme.common.unreadIconColor};
  font-size: 0.7rem;

  svg {
    width: 16px;
    height: 15px;
  }
`;

export const UnreadBadge = styled.span`
  background-color: ${({ theme }) => theme.badge.bgColor};
  color: ${({ theme }) => theme.badge.textColor};
  font-size: 0.7rem;
  font-weight: 500;
  border-radius: 50%;
  min-width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  flex-shrink: 0;
  margin-left: 6px;
`;

export const PinIcon = styled.span`
  display: inline-flex;
  align-items: center;
  margin-left: 5px;
  color: ${({ theme }) => theme.common.subHeadingColor};
  opacity: 0.5;

  svg {
    width: 14px;
    height: 14px;
  }
`;

export const OnlineDot = styled.span`
  position: absolute;
  bottom: 1px;
  right: 1px;
  width: 10px;
  height: 10px;
  background-color: #4caf50;
  border-radius: 50%;
  border: 2px solid ${({ theme }) => theme.sidebar.bg};
`;

export const TypingText = styled.span`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.common.tertiaryColor};
  font-style: italic;
`;
