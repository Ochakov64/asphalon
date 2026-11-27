import styled, { css, keyframes } from 'styled-components';

const glisten = keyframes`
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(150px);
  }
`;

export const Container = styled.div`
  background: ${(props) => props.theme.splash.bg};
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
`;

export const LogoWrapper = styled.div`
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    left: -100px;
    bottom: 0;
    top: 0;
    width: 100px;
    background: ${(props) => props.theme.splash.gradient};
    animation: ${glisten} 2s ease-in 0.8s infinite;
  }
`;

export const LogoText = styled.h1`
  z-index: 3;
  position: relative;
  color: #808CC2;
  font-size: 3rem;
  font-weight: 300;
  letter-spacing: 6px;
  user-select: none;
`;

export const Progress = styled.div<{ $progress: number }>`
  max-width: 400px;
  height: 4px;
  width: 90%;
  margin: 20px auto 30px;
  background: ${(props) => props.theme.splash.progressBg};
  position: relative;
  border-radius: 2px;

  &::after {
    content: '';
    position: absolute;
    height: 100%;
    background: ${(props) => props.theme.splash.progressAfterBg};
    transition: width 2s linear;
    border-radius: 2px;

    ${(props) => css`
      width: ${props.$progress}%;
    `};
  }
`;

export const Title = styled.h2`
  color: ${(props) => props.theme.splash.titleColor};
  font-size: 1.1rem;
  font-weight: 500;
  margin-bottom: 10px;
`;

export const SubTitle = styled.p`
  color: ${(props) => props.theme.splash.subTitleColor};
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 4px;
`;
