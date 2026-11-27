import styled from 'styled-components';

export const BannerContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  background-color: ${({ theme }) => theme.sidebar.notificationBg};
  cursor: pointer;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.sidebar.hoverBg};
  }
`;

export const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.common.tertiaryColor};
  flex-shrink: 0;
  color: #fff;

  svg {
    width: 20px;
    height: 20px;
  }
`;

export const TextContent = styled.div`
  flex: 1;
  overflow: hidden;
`;

export const BannerTitle = styled.div`
  font-size: 0.9rem;
  font-weight: 500;
  color: ${({ theme }) => theme.common.mainHeadingColor};
  margin-bottom: 2px;
`;

export const BannerSubtitle = styled.div`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.common.textSecondaryColor};
`;

export const CloseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  cursor: pointer;
  color: ${({ theme }) => theme.common.headerIconColor};
  flex-shrink: 0;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.sidebar.activeBg};
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;
