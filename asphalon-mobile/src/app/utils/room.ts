import { MatrixClient, Room } from 'matrix-js-sdk';

export function getRoomAvatarUrl(
  mx: MatrixClient,
  room: Room
): string {
  const avatarUrl = room.getAvatarUrl(mx.baseUrl, 48, 48, 'scale');
  if (avatarUrl) {
    return avatarUrl;
  }
  return 'https://via.placeholder.com/48?text=' + encodeURIComponent(room.name || 'Room');
}

export function getDirectRoomAvatarUrl(
  mx: MatrixClient,
  room: Room
): string {
  // For DMs, try to get the other user's avatar
  const members = room.getJoinedMembers();
  const otherMember = members.find((m) => m.userId !== mx.getUserId());
  
  if (otherMember) {
    const avatarUrl = otherMember.getMxcAvatarUrl?.();
    if (avatarUrl) {
      return mx.mxcUrlToHttp(avatarUrl, 48, 48, 'scale') || '';
    }
  }
  
  return getRoomAvatarUrl(mx, room);
}
