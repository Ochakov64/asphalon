import React, { useState, useCallback } from 'react';
import {
  BannerContainer,
  IconWrapper,
  TextContent,
  BannerTitle,
  BannerSubtitle,
  CloseButton,
} from './styles';

export default function NotificationBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );

  const handleClick = useCallback(() => {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          setPermissionGranted(true);
        }
      });
    }
  }, []);

  const handleDismiss = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed(true);
  }, []);

  if (dismissed || permissionGranted) return null;

  return (
    <BannerContainer onClick={handleClick}>
      <IconWrapper>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
        </svg>
      </IconWrapper>
      <TextContent>
        <BannerTitle>Get notified of new messages</BannerTitle>
        <BannerSubtitle>Turn on desktop notifications</BannerSubtitle>
      </TextContent>
      <CloseButton onClick={handleDismiss} title="Dismiss">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </CloseButton>
    </BannerContainer>
  );
}
