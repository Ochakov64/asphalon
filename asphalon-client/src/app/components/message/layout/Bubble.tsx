import React, { ReactNode } from 'react';
import classNames from 'classnames';
import { Box, ContainerColor, as, color } from 'folds';
import * as css from './layout.css';

type BubbleArrowProps = {
  variant: ContainerColor;
  className?: string;
};
function BubbleLeftArrow({ variant, className }: BubbleArrowProps) {
  return (
    <svg
      className={classNames(css.BubbleLeftArrow, className)}
      width="9"
      height="8"
      viewBox="0 0 9 8"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.00004 8V0H4.82847C3.04666 0 2.15433 2.15428 3.41426 3.41421L8.00004 8H9.00004Z"
        fill={color[variant].Container}
      />
    </svg>
  );
}

function BubbleRightArrow({ className }: { className?: string }) {
  return (
    <svg
      className={classNames(css.BubbleRightArrow, className)}
      width="9"
      height="8"
      viewBox="0 0 9 8"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M-4.37114e-08 8V0H4.17157C5.95338 0 6.84571 2.15428 5.58579 3.41421L1 8H-4.37114e-08Z"
        fill="var(--wa-sent-bubble-color, #E8EAFA)"
      />
    </svg>
  );
}

type BubbleLayoutProps = {
  hideBubble?: boolean;
  before?: ReactNode;
  header?: ReactNode;
  sent?: boolean;
};

export const BubbleLayout = as<'div', BubbleLayoutProps>(
  ({ hideBubble, before, header, sent, children, ...props }, ref) => (
    <Box
      gap="300"
      {...props}
      ref={ref}
      className={classNames(props.className, sent && css.BubbleSentRow)}
    >
      {!sent && (
        <Box className={css.BubbleBefore} shrink="No">
          {before}
        </Box>
      )}
      <Box grow="Yes" direction="Column" alignItems={sent ? 'End' : undefined}>
        {!sent && header}
        {hideBubble ? (
          children
        ) : (
          <Box
            className={classNames(
              sent ? css.BubbleContentSent : css.BubbleContent,
              !sent && before && css.BubbleContentArrowLeft,
              sent && css.BubbleContentArrowRight
            )}
            direction="Column"
          >
            {!sent && before && <BubbleLeftArrow variant="SurfaceVariant" />}
            {sent && <BubbleRightArrow />}
            {children}
          </Box>
        )}
      </Box>
    </Box>
  )
);
