import styled from 'styled-components';

export const SidebarContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex: 0 0 30%;
  max-width: 30%;
  min-width: 300px;
  border-right: 1px solid ${({ theme }) => theme.common.borderColor};
  background-color: ${({ theme }) => theme.sidebar.bg};
  height: 100%;
  user-select: none;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 50px;
  padding: 0 16px;
  background-color: ${({ theme }) => theme.sidebar.headerBg};
`;

export const HeaderAvatar = styled.img`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  cursor: pointer;
`;

export const HeaderAvatarFallback = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.common.secondaryColor};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: ${({ theme }) => theme.common.subHeadingColor};
  font-size: 0.95rem;
  font-weight: 500;
`;

export const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const ActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: transparent;
  cursor: pointer;
  color: ${({ theme }) => theme.common.headerIconColor};
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.sidebar.hoverBg};
  }

  &:active {
    background-color: ${({ theme }) => theme.sidebar.activeBg};
  }

  svg {
    width: 22px;
    height: 22px;
  }
`;

export const ActionButtonWrapper = styled.div`
  position: relative;
  display: inline-flex;
`;

export const InviteBadge = styled.span`
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background-color: ${({ theme }) => theme.badge.bgColor};
  color: ${({ theme }) => theme.badge.textColor};
  font-size: 0.65rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
`;

export const ContactContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;

  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: ${({ theme }) => theme.common.scrollbarThumbColor};
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
`;
