import { DefaultTheme } from 'styled-components';

// Asphalon Dark Theme — matching piyushyadav0191/Full-Stack-Whatsapp-Clone palette
// with Asphalon blue (#808CC2) replacing WhatsApp green (#00A884)
export const asphalonDarkTheme: DefaultTheme = {
  splash: {
    bg: '#111B21',
    gradient:
      'linear-gradient(90deg, rgba(17,27,33,0.5) 0, rgba(17,27,33,0.5) 33.33%, rgba(17,27,33,0) 44.1%, rgba(17,27,33,0) 55.8%, rgba(17,27,33,0.5) 66.66%, rgba(17,27,33,0.5))',
    logoFill: '#8696A0',
    progressBg: '#2A3942',
    progressAfterBg: '#6A75A8',
    titleColor: '#E9EDEF',
    subTitleColor: 'rgba(233, 237, 239, 0.45)',
    iconColor: '#E9EDEF',
  },
  layout: {
    bg: '#111B21',
    contentBoxShadowColor: '0 1px 1px 0 rgba(0,0,0,0.06), 0 2px 5px 0 rgba(0,0,0,0.2)',
  },
  sidebar: {
    headerBg: '#202C33',
    bg: '#111B21',
    hoverBg: '#202C33',
    activeBg: '#2A3942',
    notificationBg: '#182229',
  },
  search: {
    iconColor: '#8696A0',
    inputBg: '#202C33',
  },
  options: {
    bg: '#233138',
    boxShadow: '0 2px 5px 0 rgba(0,0,0,0.26), 0 2px 10px 0 rgba(0,0,0,0.16)',
  },
  unselectedChat: {
    bg: '#222E35',
    borderColor: '#6A75A8',
  },
  chatRoom: {
    bg: '#0B141A',
    scrollBtnBoxShadow: '0 1px 1px 0 rgba(0,0,0,0.06), 0 2px 5px 0 rgba(0,0,0,0.2)',
    profileBoxShadow: 'rgba(0,0,0,0.08) 0px 1px 3px 0px',
    profileHeadingColor: '#6A75A8',
    profileActionColor: 'rgb(223, 51, 51)',
    headerBg: '#202C33',
    footerBg: '#202C33',
    inputBg: '#2A3942',
  },
  common: {
    borderColor: '#222D34',
    primaryColor: '#111B21',
    mainHeadingColor: '#E9EDEF',
    subHeadingColor: '#8696A0',
    secondaryColor: '#202C33',
    tertiaryColor: '#6A75A8',
    readIconColor: '#808CC2',
    unreadIconColor: '#8696A0',
    headerIconColor: '#AEBAC1',
    textPrimaryColor: '#E9EDEF',
    textSecondaryColor: '#8696A0',
    scrollbarThumbColor: '#374045',
  },
  alert: {
    infoColor: '#085373',
    iconContainerColor: 'rgba(233, 237, 239, 0.8)',
    closeIconColor: '#E9EDEF',
  },
  badge: {
    textColor: '#E9EDEF',
    bgColor: '#6A75A8',
  },
  sentMessage: {
    textColor: '#E9EDEF',
    bgColor: '#363F72',
  },
  receivedMessage: {
    textColor: '#E9EDEF',
    bgColor: '#1E2A31',
  },
  encryptionMessage: {
    bgColor: '#202C33',
    textColor: '#E9EDEF',
  },
};
