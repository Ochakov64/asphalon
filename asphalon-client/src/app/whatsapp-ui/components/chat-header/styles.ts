import styled from 'styled-components';

export const Container = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 59px;
  padding: 0 16px;
  background-color: ${({ theme }) => theme.chatRoom.headerBg};
  flex-shrink: 0;
`;

export const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
  overflow: hidden;
  cursor: pointer;
`;

export const Avatar = styled.img`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
`;

export const AvatarFallback = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.common.secondaryColor};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: ${({ theme }) => theme.common.subHeadingColor};
  font-size: 0.95rem;
  font-weight: 500;
`;

export const Info = styled.div`
  overflow: hidden;
`;

export const Name = styled.div`
  font-size: 1rem;
  font-weight: 600;
  color: ${({ theme }) => theme.common.mainHeadingColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const Subtitle = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.common.textSecondaryColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
`;

export const HeaderButton = styled.button`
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
