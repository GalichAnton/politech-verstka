export type PlayerProfile = { id: string; name: string };
export type ProfileSession = {
  profiles: PlayerProfile[];
  activeProfileId: string | null;
  storageStatus: 'ready' | 'unavailable' | 'invalid';
};
export { maxPlayerNameLength, profileStorageKey } from './constants.js';
export function readProfileSession(): ProfileSession;
export function enterProfile(
  session: ProfileSession,
  name: string,
): { session: ProfileSession; error: string | null };
export function chooseProfile(session: ProfileSession, id: string): ProfileSession;
export function saveProfileSession(session: ProfileSession): ProfileSession;
