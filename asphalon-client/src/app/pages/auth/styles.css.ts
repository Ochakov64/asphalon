import { style } from '@vanilla-extract/css';
import { DefaultReset, color, config, toRem } from 'folds';

export const AuthLayout = style({
  minHeight: '100vh',
  minWidth: '100vw',
  // ASPHALON: Dark fallback color matching the image tones
  backgroundColor: '#0d1117',
  color: color.Background.OnContainer,
  padding: 0,
  margin: 0,
  position: 'relative',
  boxSizing: 'border-box',
  overflow: 'hidden',
  // ASPHALON: Background image using fixed positioning with inset
  '::before': {
    content: '""',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: 'url("/public/res/images/asphalon-bg.jpg")',
    backgroundSize: 'cover',
    backgroundPosition: 'center 70%',
    backgroundRepeat: 'no-repeat',
    zIndex: 0,
    margin: 0,
    padding: 0,
  },
  // ASPHALON: Dark overlay for text readability
  '::after': {
    content: '""',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 0,
    margin: 0,
    padding: 0,
  },
});

export const AuthCard = style({
  marginTop: '3vh',
  maxWidth: toRem(460),
  width: '100%',
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
  borderRadius: config.radii.R400,
  boxShadow: '0 1px 1px 0 rgba(0,0,0,.06), 0 2px 5px 0 rgba(0,0,0,.2)',
  overflow: 'hidden',
  position: 'relative',
  zIndex: 1,
});

export const AuthLogo = style([
  DefaultReset,
  {
    width: toRem(26),
    height: toRem(26),

    borderRadius: '50%',
  },
]);

export const AuthHeader = style({
  padding: `0 ${config.space.S400}`,
  borderBottomWidth: config.borderWidth.B300,
  backgroundColor: '#808CC2',
  color: '#fff',
});

export const AuthCardContent = style({
  maxWidth: toRem(402),
  width: '100%',
  margin: 'auto',
  padding: config.space.S400,
  paddingTop: config.space.S700,
  paddingBottom: toRem(44),
  gap: toRem(44),
});

export const AuthFooter = style({
  padding: config.space.S200,
  position: 'relative',
  zIndex: 1,
});
