import styled from 'styled-components';

// ASPHALON: Simplified layout - uses fixed positioning for full screen coverage
export const App = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  background-color: ${({ theme }) => theme.layout.bg};
  overflow: hidden;
`;

export const Content = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* ASPHALON: Removed centering and max-width - use full screen on all devices */
`;
