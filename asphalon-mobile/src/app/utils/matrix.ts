import { MatrixClient, Room } from 'matrix-js-sdk';

export function getCanonicalAliasOrRoomId(mx: MatrixClient, roomId: string): string {
  const room = mx.getRoom(roomId);
  return room?.getCanonicalAlias() || roomId;
}

export function getRoomAvatarUrl(
  mx: MatrixClient,
  room: Room,
  useAuthentication: boolean
): string | null {
  const avatarMxc = room.getMxcAvatarUrl();
  if (!avatarMxc) return null;

  return mx.mxcUrlToHttp(avatarMxc, 96, 96, 'crop', useAuthentication) || null;
}
