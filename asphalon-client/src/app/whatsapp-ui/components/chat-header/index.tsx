import React from 'react';
import {
  Container,
  LeftSection,
  Avatar,
  AvatarFallback,
  Info,
  Name,
  Subtitle,
  RightSection,
  HeaderButton,
} from './styles';
import Icon from '../icons';

type ChatHeaderProps = {
  name: string;
  avatarUrl?: string;
  subtitle?: string;
  onSearchClick?: () => void;
  onMenuClick?: () => void;
  onProfileClick?: () => void;
};

function nameInitials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ChatHeader({
  name,
  avatarUrl,
  subtitle,
  onSearchClick,
  onMenuClick,
  onProfileClick,
}: ChatHeaderProps) {
  return (
    <Container>
      <LeftSection onClick={onProfileClick}>
        {avatarUrl ? (
          <Avatar src={avatarUrl} alt={name} />
        ) : (
          <AvatarFallback>{nameInitials(name)}</AvatarFallback>
        )}
        <Info>
          <Name>{name}</Name>
          {subtitle && <Subtitle>{subtitle}</Subtitle>}
        </Info>
      </LeftSection>
      <RightSection>
        {onSearchClick && (
          <HeaderButton onClick={onSearchClick} title="Search">
            <Icon id="search" />
          </HeaderButton>
        )}
        {onMenuClick && (
          <HeaderButton onClick={onMenuClick} title="Menu">
            <Icon id="menu" />
          </HeaderButton>
        )}
      </RightSection>
    </Container>
  );
}
