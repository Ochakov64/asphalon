import styled from 'styled-components';

export const FooterWrapper = styled.div`
  display: flex;
  align-items: center;
  min-height: 62px;
  padding: 8px 16px;
  background-color: ${({ theme }) => theme.chatRoom.footerBg};
  flex-shrink: 0;
`;
