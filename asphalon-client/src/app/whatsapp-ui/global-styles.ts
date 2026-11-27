import { createGlobalStyle, keyframes } from 'styled-components';

export const rotateAnimation = keyframes`
  from { transform: rotate(-90deg); }
  to { transform: rotate(0deg); }
`;

export const typingDots = keyframes`
  0%, 100% { transform: scale(0.6); opacity: 0.3; }
  50% { transform: scale(1); opacity: 1; }
`;

export const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
`;

export const fadeInScale = keyframes`
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
`;

export const dropdownEnter = keyframes`
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

export const subtlePulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.7; }
`;

const WhatsAppGlobalStyle = createGlobalStyle`
  * {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  ::selection {
    background-color: ${({ theme }) => theme.common.tertiaryColor};
    color: #fff;
  }

  ::-webkit-scrollbar {
    width: 6px !important;
    height: 6px !important;
  }

  ::-webkit-scrollbar-thumb {
    background-color: ${({ theme }) => theme.common.scrollbarThumbColor};
    border-radius: 3px;
    &:hover {
      background-color: ${({ theme }) => theme.common.scrollbarThumbColor}cc;
    }
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  input, textarea, button {
    font-family: inherit;
  }
`;

export default WhatsAppGlobalStyle;
