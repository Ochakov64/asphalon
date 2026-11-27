import { atom } from 'jotai';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MatrixCall } from 'matrix-js-sdk';

export type CallRecord = {
  id: string;
  roomId: string;
  roomName: string;
  type: 'voice' | 'video';
  direction: 'incoming' | 'outgoing';
  startedAt: string;
  endedAt?: string;
  status: 'missed' | 'answered' | 'declined' | 'ongoing';
};

const storage = createJSONStorage<CallRecord[]>(() => AsyncStorage);

export const callHistoryAtom = atomWithStorage<CallRecord[]>(
  '@asphalon/callHistory',
  [],
  storage,
);

export const activeCallAtom = atom<MatrixCall | null>(null);
export const incomingCallAtom = atom<MatrixCall | null>(null);
