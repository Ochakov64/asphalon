import 'styled-components';

declare module 'styled-components' {
  export interface DefaultTheme {
    splash: {
      bg: string;
      gradient: string;
      logoFill: string;
      progressBg: string;
      progressAfterBg: string;
      titleColor: string;
      subTitleColor: string;
      iconColor: string;
    };
    layout: {
      bg: string;
      contentBoxShadowColor: string;
    };
    sidebar: {
      headerBg: string;
      bg: string;
      hoverBg: string;
      activeBg: string;
      notificationBg: string;
    };
    search: {
      iconColor: string;
      inputBg: string;
    };
    options: {
      bg: string;
      boxShadow: string;
    };
    unselectedChat: {
      bg: string;
      borderColor: string;
    };
    chatRoom: {
      bg: string;
      scrollBtnBoxShadow: string;
      profileBoxShadow: string;
      profileHeadingColor: string;
      profileActionColor: string;
      headerBg: string;
      footerBg: string;
      inputBg: string;
    };
    common: {
      borderColor: string;
      primaryColor: string;
      mainHeadingColor: string;
      subHeadingColor: string;
      secondaryColor: string;
      tertiaryColor: string;
      readIconColor: string;
      unreadIconColor: string;
      headerIconColor: string;
      textPrimaryColor: string;
      textSecondaryColor: string;
      scrollbarThumbColor: string;
    };
    alert: {
      infoColor: string;
      iconContainerColor: string;
      closeIconColor: string;
    };
    badge: {
      textColor: string;
      bgColor: string;
    };
    sentMessage: {
      textColor: string;
      bgColor: string;
    };
    receivedMessage: {
      textColor: string;
      bgColor: string;
    };
    encryptionMessage: {
      textColor: string;
      bgColor: string;
    };
  }
}
