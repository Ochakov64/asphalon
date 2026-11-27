import { useMemo } from 'react';
import { useAtomValue } from 'jotai';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { mDirectAtom } from '../../../state/mDirectList';
import { roomToParentsAtom } from '../../../state/room/roomToParents';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { useOrphanRooms, useDirects } from '../../../state/hooks/roomList';

// ASPHALON: Combined hook for unified WhatsApp-style chat list
// Merges DMs and group rooms into a single array
export const useAllChats = () => {
  const mx = useMatrixClient();
  const mDirects = useAtomValue(mDirectAtom);
  const roomToParents = useAtomValue(roomToParentsAtom);
  const directs = useDirects(mx, allRoomsAtom, mDirects);
  const rooms = useOrphanRooms(mx, allRoomsAtom, mDirects, roomToParents);

  const allChats = useMemo(
    () => [...directs, ...rooms],
    [directs, rooms]
  );

  return { allChats, mDirects };
};
