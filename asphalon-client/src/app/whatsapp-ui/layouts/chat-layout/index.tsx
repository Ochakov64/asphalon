import React, { ReactNode } from 'react';
import { App, Content } from './styles';

type ChatLayoutProps = {
  children: ReactNode;
};

export default function ChatLayout({ children }: ChatLayoutProps) {
  return (
    <App>
      <Content>{children}</Content>
    </App>
  );
}
