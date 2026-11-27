import React from 'react';
import { Container, Title, Subtitle, LockInfo } from './styles';
import Icon from '../icons';

export default function UnselectedPage() {
  return (
    <Container>
      <Title>ASPHALON</Title>
      <Subtitle>
        Send and receive messages securely. Select a chat from the sidebar to start
        messaging, or create a new conversation.
      </Subtitle>
      <LockInfo>
        <Icon id="lock" />
        <span>End-to-end encrypted</span>
      </LockInfo>
    </Container>
  );
}
