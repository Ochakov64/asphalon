import type { MatrixClient } from 'matrix-js-sdk';
import type { MatrixError } from 'matrix-js-sdk/lib/types';
import { useCallback, useRef } from 'react';
import { AsyncState, useAsyncCallback } from './useAsyncCallback';
import { PasswordResetEmailCallback, PasswordResetEmailResponse } from './types';

export const usePasswordResetEmail = (
  mx: MatrixClient
): [AsyncState<PasswordResetEmailResponse, MatrixError>, PasswordResetEmailCallback] => {
  const sendAttemptRef = useRef(1);

  const passwordResetEmailCallback: PasswordResetEmailCallback = useCallback(
    async (email) => {
      const sendAttempt = sendAttemptRef.current;
      sendAttemptRef.current += 1;

      const result = await mx.requestPasswordEmailToken(
        email,
        mx.generateClientSecret(),
        sendAttempt
      );

      return {
        email,
        sid: result.sid,
      };
    },
    [mx]
  );

  const [passwordResetEmailState, passwordResetEmail] = useAsyncCallback<
    PasswordResetEmailResponse,
    MatrixError,
    Parameters<PasswordResetEmailCallback>
  >(passwordResetEmailCallback);

  return [passwordResetEmailState, passwordResetEmail];
};
