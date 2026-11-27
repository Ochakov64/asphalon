import styled from 'styled-components';

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  background-color: ${({ theme }) => theme.unselectedChat.bg};
  border-bottom: 6px solid ${({ theme }) => theme.unselectedChat.borderColor};
  user-select: none;
`;

export const Title = styled.h1`
  font-size: 32px;
  font-weight: 200;
  color: ${({ theme }) => theme.common.mainHeadingColor};
  margin-bottom: 10px;
  letter-spacing: 1px;
`;

export const Subtitle = styled.p`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.common.textSecondaryColor};
  text-align: center;
  max-width: 460px;
  line-height: 1.6;
`;

export const LockInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 40px;
  color: ${({ theme }) => theme.common.subHeadingColor};
  font-size: 0.75rem;
  opacity: 0.5;

  svg {
    width: 10px;
    height: 12px;
  }
`;
