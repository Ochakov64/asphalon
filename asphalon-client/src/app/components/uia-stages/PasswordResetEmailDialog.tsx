import React, { useEffect, useCallback, FormEventHandler } from 'react';
import { Dialog, Text, Box, Button, config, Input, color, Spinner } from 'folds';
import { AsyncState, AsyncStatus } from '../../hooks/useAsyncCallback';
import { PasswordResetEmailCallback, PasswordResetEmailResponse } from '../../hooks/types';
import type { MatrixError } from 'matrix-js-sdk/lib/types';

function PasswordResetEmailErrorDialog({
  title,
  message,
  defaultEmail,
  onRetry,
  onCancel,
}: {
  title: string;
  message: string;
  defaultEmail?: string;
  onRetry: (email: string) => void;
  onCancel: () => void;
}) {
  const handleFormSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    const { retryEmailInput } = evt.target as HTMLFormElement & {
      retryEmailInput: HTMLInputElement;
    };
    const email = retryEmailInput.value;
    onRetry(email);
  };

  return (
    <Dialog>
      <Box
        as="form"
        onSubmit={handleFormSubmit}
        style={{ padding: config.space.S400 }}
        direction="Column"
        gap="400"
      >
        <Box direction="Column" gap="100">
          <Text size="H4">{title}</Text>
          <Text>{message}</Text>
          <Text as="label" size="L400" style={{ paddingTop: config.space.S400 }}>
            Email
          </Text>
          <Input
            name="retryEmailInput"
            variant="Background"
            size="500"
            outlined
            defaultValue={defaultEmail}
            required
            type="email"
          />
        </Box>
        <Button variant="Primary" type="submit">
          <Text as="span" size="B400">
            Send Reset Link
          </Text>
        </Button>
        <Button variant="Critical" fill="None" outlined type="button" onClick={onCancel}>
          <Text as="span" size="B400">
            Cancel
          </Text>
        </Button>
      </Box>
    </Dialog>
  );
}

export function PasswordResetEmailDialog({
  email,
  sid,
  emailState,
  requestEmailToken,
  onEmailSent,
  onCancel,
}: {
  email?: string;
  sid?: string;
  emailState: AsyncState<PasswordResetEmailResponse, MatrixError>;
  requestEmailToken: PasswordResetEmailCallback;
  onEmailSent: (sid: string) => void;
  onCancel: () => void;
}) {
  const handleEmailSubmit = useCallback(
    (userEmail: string) => {
      requestEmailToken(userEmail);
    },
    [requestEmailToken]
  );

  const handleSubmit = useCallback(() => {
    if (sid) {
      onEmailSent(sid);
    }
  }, [sid, onEmailSent]);

  useEffect(() => {
    if (email && !sid && emailState.status === AsyncStatus.Idle) {
      requestEmailToken(email);
    }
  }, [email, sid, emailState, requestEmailToken]);

  if (emailState.status === AsyncStatus.Loading) {
    return (
      <Box direction="Column" alignItems="Center" gap="400">
        <Spinner variant="Secondary" size="600" />
        <Text style={{ color: color.Secondary.Main }}>Sending password reset email...</Text>
      </Box>
    );
  }

  if (emailState.status === AsyncStatus.Error) {
    return (
      <PasswordResetEmailErrorDialog
        title={emailState.error.errcode ?? 'Verify Email'}
        message={
          emailState.error?.data?.error ??
          emailState.error.message ??
          'Failed to send password reset email.'
        }
        defaultEmail={email}
        onRetry={handleEmailSubmit}
        onCancel={onCancel}
      />
    );
  }

  if (emailState.status === AsyncStatus.Success) {
    return (
      <Dialog>
        <Box style={{ padding: config.space.S400 }} direction="Column" gap="400">
          <Box direction="Column" gap="100">
            <Text size="H4">Reset Link Sent</Text>
            <Text>
              We have sent a password reset link to "{emailState.data.email}".
              Please check your email and click the link to continue.
            </Text>
            <Text size="T300" style={{ color: color.Secondary.Main }}>
              Note: The link will expire in 1 hour.
            </Text>
          </Box>
          <Button variant="Primary" onClick={handleSubmit}>
            <Text as="span" size="B400">
              I have checked my email
            </Text>
          </Button>
          <Button variant="Critical" fill="None" outlined type="button" onClick={onCancel}>
            <Text as="span" size="B400">
              Cancel
            </Text>
          </Button>
        </Box>
      </Dialog>
    );
  }

  if (!email) {
    return (
      <PasswordResetEmailErrorDialog
        title="Provide Email"
        message="Enter your email address to receive a password reset link."
        onRetry={handleEmailSubmit}
        onCancel={onCancel}
      />
    );
  }

  return null;
}
