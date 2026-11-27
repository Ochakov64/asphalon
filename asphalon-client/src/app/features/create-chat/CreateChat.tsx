import { Box, Button, color, Icon, Icons, Input, Spinner, Text } from 'folds';
import React, { FormEventHandler, useCallback, useState } from 'react';
import { MatrixClient, MatrixError, Preset, Visibility } from 'matrix-js-sdk';
import { useNavigate } from 'react-router-dom';
// ASPHALON: SettingTile, SequenceCard, Switch, config removed - encryption toggle hidden
import { addRoomIdToMDirect, isUserId } from '../../utils/matrix';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { ErrorCode } from '../../cs-errorcode';
import { millisecondsToMinutes } from '../../utils/common';
// ASPHALON: createRoomEncryptionState removed - encryption disabled by default
import { useAlive } from '../../hooks/useAlive';
import { getHomeRoomPath } from '../../pages/pathUtils';
import { AccountDataEvent } from '../../../types/matrix/accountData';
import { Membership } from '../../../types/matrix/room';

// ASPHALON: Find existing DM room with a user
const findExistingDM = (mx: MatrixClient, userId: string): string | undefined => {
  // Check m.direct account data for existing DM
  const mDirectsEvent = mx.getAccountData(AccountDataEvent.Direct as any);
  if (!mDirectsEvent) return undefined;

  const userIdToRoomIds: Record<string, string[]> = mDirectsEvent.getContent();
  const roomIds = userIdToRoomIds[userId];

  if (!roomIds || roomIds.length === 0) return undefined;

  // Find a room where we're joined and other user is either joined OR invited
  for (const roomId of roomIds) {
    const room = mx.getRoom(roomId);
    if (room && room.getMyMembership() === Membership.Join) {
      const otherMember = room.getMember(userId);
      // ASPHALON: Consider room valid if other user is joined OR invited (pending invite)
      if (otherMember && (
        otherMember.membership === Membership.Join ||
        otherMember.membership === Membership.Invite
      )) {
        return roomId;
      }
      // If other user left/banned, don't return this room - allow creating a new DM
    }
  }

  return undefined;
};

type CreateChatProps = {
  defaultUserId?: string;
};
export function CreateChat({ defaultUserId }: CreateChatProps) {
  const mx = useMatrixClient();
  const alive = useAlive();
  const navigate = useNavigate();

  // ASPHALON: Encryption disabled by default - will be premium feature later
  const [invalidUserId, setInvalidUserId] = useState(false);
  const [userNotFound, setUserNotFound] = useState(false);

  // ASPHALON: Get the server part from current user's ID for auto-completion
  const getServerFromUserId = (userId: string | undefined): string => {
    if (!userId) return '';
    const match = userId.match(/:(.+)$/);
    return match ? match[1] : '';
  };
  const currentServer = getServerFromUserId(mx.getUserId() ?? undefined);

  // ASPHALON: Convert short username to full Matrix ID
  const normalizeUserId = (input: string): string => {
    let userId = input.trim();

    // If it's already a valid Matrix ID, return as-is
    if (isUserId(userId)) {
      return userId;
    }

    // Remove @ prefix if present
    if (userId.startsWith('@')) {
      userId = userId.slice(1);
    }

    // If no server part, add current server
    if (!userId.includes(':') && currentServer) {
      userId = `@${userId}:${currentServer}`;
    } else if (!userId.startsWith('@')) {
      userId = `@${userId}`;
    }

    return userId;
  };

  // ASPHALON: Encryption disabled - rooms are created without encryption
  const [createState, create] = useAsyncCallback<string, Error | MatrixError, [string]>(
    useCallback(
      async (userId) => {
        const result = await mx.createRoom({
          is_direct: true,
          invite: [userId],
          visibility: Visibility.Private,
          preset: Preset.TrustedPrivateChat,
          initial_state: [],
        });

        addRoomIdToMDirect(mx, result.room_id, userId);

        return result.room_id;
      },
      [mx]
    )
  );
  const loading = createState.status === AsyncStatus.Loading;
  const error = createState.status === AsyncStatus.Error ? createState.error : undefined;
  const disabled = createState.status === AsyncStatus.Loading;

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (evt) => {
    evt.preventDefault();
    setInvalidUserId(false);
    setUserNotFound(false);

    const target = evt.target as HTMLFormElement | undefined;
    const userIdInput = target?.userIdInput as HTMLInputElement | undefined;
    const rawInput = userIdInput?.value.trim();

    if (!userIdInput || !rawInput) return;

    // ASPHALON: Normalize the input to a full Matrix ID
    const userId = normalizeUserId(rawInput);

    if (!isUserId(userId)) {
      setInvalidUserId(true);
      return;
    }

    // ASPHALON: Check if DM already exists with this user
    const existingDMRoomId = findExistingDM(mx, userId);
    if (existingDMRoomId) {
      // Navigate to existing DM instead of creating new one
      userIdInput.value = '';
      navigate(getHomeRoomPath(existingDMRoomId));
      return;
    }

    // ASPHALON: Check if user exists before creating chat
    try {
      await mx.getProfileInfo(userId);
    } catch (err) {
      // User doesn't exist
      setUserNotFound(true);
      return;
    }

    create(userId).then((roomId) => {
      if (alive()) {
        userIdInput.value = '';
        navigate(getHomeRoomPath(roomId));
      }
    });
  };

  return (
    <Box as="form" onSubmit={handleSubmit} grow="Yes" direction="Column" gap="500">
      <Box direction="Column" gap="100">
        <Text size="L400">Username</Text>
        <Input
          defaultValue={defaultUserId}
          placeholder="username"
          name="userIdInput"
          variant="SurfaceVariant"
          size="500"
          radii="400"
          required
          autoFocus
          autoComplete="off"
          disabled={disabled}
        />
        {/* ASPHALON: Help text removed for cleaner UI */}
        {invalidUserId && (
          <Box style={{ color: color.Critical.Main }} alignItems="Center" gap="100">
            <Icon src={Icons.Warning} filled size="50" />
            <Text size="T200" style={{ color: color.Critical.Main }}>
              <b>Invalid username format. Check the username and try again.</b>
            </Text>
          </Box>
        )}
        {userNotFound && (
          <Box style={{ color: color.Critical.Main }} alignItems="Center" gap="100">
            <Icon src={Icons.Warning} filled size="50" />
            <Text size="T200" style={{ color: color.Critical.Main }}>
              <b>User not found. This user doesn't exist on the server.</b>
            </Text>
          </Box>
        )}
      </Box>
      {/* ASPHALON: Encryption toggle hidden - encryption disabled by default, will be premium feature later */}
      {error && (
        <Box style={{ color: color.Critical.Main }} alignItems="Center" gap="200">
          <Icon src={Icons.Warning} filled size="100" />
          <Text size="T300" style={{ color: color.Critical.Main }}>
            <b>
              {error instanceof MatrixError && error.name === ErrorCode.M_LIMIT_EXCEEDED
                ? `Server rate-limited your request for ${millisecondsToMinutes(
                    (error.data.retry_after_ms as number | undefined) ?? 0
                  )} minutes!`
                : error.message}
            </b>
          </Text>
        </Box>
      )}
      <Box shrink="No" direction="Column" gap="200">
        <Button
          type="submit"
          size="500"
          variant="Primary"
          radii="400"
          disabled={disabled}
          before={loading && <Spinner variant="Primary" fill="Solid" size="200" />}
        >
          <Text size="B500">Create</Text>
        </Button>
      </Box>
    </Box>
  );
}
