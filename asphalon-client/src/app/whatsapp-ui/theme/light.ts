import { DefaultTheme } from 'styled-components';

// Asphalon Light Theme — WhatsApp Web light mode with Asphalon blue (#808CC2) branding
export const asphalonLightTheme: DefaultTheme = {
  splash: {
    bg: '#F0F2F5',
    gradient:
      'linear-gradient(90deg, rgba(240,242,245,0.5) 0, rgba(240,242,245,0.5) 33.33%, rgba(240,242,245,0) 44.1%, rgba(240,242,245,0) 55.8%, rgba(240,242,245,0.5) 66.66%, rgba(240,242,245,0.5))',
    logoFill: '#BFC8D0',
    progressBg: '#E9EDEF',
    progressAfterBg: '#808CC2',
    titleColor: '#41525D',
    subTitleColor: 'rgba(0, 0, 0, 0.45)',
    iconColor: 'rgba(0, 0, 0, 0.25)',
  },
  layout: {
    bg: '#dddbd1',
    contentBoxShadowColor: '0 1px 1px 0 rgba(0,0,0,0.06), 0 2px 5px 0 rgba(0,0,0,0.2)',
  },
  sidebar: {
    headerBg: '#F0F2F5',
    bg: '#FFFFFF',
    hoverBg: '#F5F6F6',
    activeBg: '#F0F2F5',
    notificationBg: '#E8EAFA',
  },
  search: {
    iconColor: '#54656F',
    inputBg: '#F0F2F5',
  },
  options: {
    bg: '#FFFFFF',
    boxShadow: '0 2px 5px 0 rgba(0,0,0,0.1), 0 2px 10px 0 rgba(0,0,0,0.08)',
  },
  unselectedChat: {
    bg: '#F0F2F5',
    borderColor: '#808CC2',
  },
  chatRoom: {
    bg: '#EFEAE2',
    scrollBtnBoxShadow: '0 1px 1px 0 rgba(0,0,0,0.06), 0 2px 5px 0 rgba(0,0,0,0.2)',
    profileBoxShadow: 'rgba(0,0,0,0.08) 0px 1px 3px 0px',
    profileHeadingColor: '#808CC2',
    profileActionColor: 'rgb(223, 51, 51)',
    headerBg: '#F0F2F5',
    footerBg: '#F0F2F5',
    inputBg: '#FFFFFF',
  },
  common: {
    borderColor: '#E9EDEF',
    primaryColor: '#FFFFFF',
    mainHeadingColor: '#111B21',
    subHeadingColor: '#667781',
    secondaryColor: '#F0F2F5',
    tertiaryColor: '#808CC2',
    readIconColor: '#808CC2',
    unreadIconColor: '#8696A0',
    headerIconColor: '#54656F',
    textPrimaryColor: '#111B21',
    textSecondaryColor: '#667781',
    scrollbarThumbColor: 'rgba(0, 0, 0, 0.2)',
  },
  alert: {
    infoColor: '#E8EAFA',
    iconContainerColor: '#111B21',
    closeIconColor: '#667781',
  },
  badge: {
    textColor: '#FFFFFF',
    bgColor: '#808CC2',
  },
  sentMessage: {
    textColor: '#111B21',
    bgColor: '#E4E8F8',
  },
  receivedMessage: {
    textColor: '#111B21',
    bgColor: '#FFFFFF',
  },
  encryptionMessage: {
    bgColor: '#FDF4C5',
    textColor: '#111B21',
  },
};
