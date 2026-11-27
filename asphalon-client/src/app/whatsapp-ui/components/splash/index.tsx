import React, { ReactNode } from 'react';
import {
  Container,
  LogoWrapper,
  LogoText,
  Progress,
  SubTitle,
} from './styles';
import Icon from '../icons';

type SplashPageProps = {
  progress?: number;
  children?: ReactNode;
};

export default function SplashPage({ progress = 0, children }: SplashPageProps) {
  return (
    <Container>
      <LogoWrapper>
        <LogoText>ASPHALON</LogoText>
      </LogoWrapper>
      <Progress $progress={progress} />
      {children}
      <SubTitle>
        <Icon id="lock" /> End-to-end encrypted
      </SubTitle>
    </Container>
  );
}
