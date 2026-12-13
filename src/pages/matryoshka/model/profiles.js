import { maxPlayerNameLength, profileFormatVersion, profileStorageKey } from './constants.js';

export { maxPlayerNameLength, profileStorageKey } from './constants.js';

export function normalizePlayerName(value) {
  return typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
}

export function validatePlayerName(value) {
  const name = normalizePlayerName(value);
  if (!name) return 'Введи имя игрока.';
  if ([...name].length > maxPlayerNameLength)
    return `Имя должно быть не длиннее ${maxPlayerNameLength} символов.`;
  return null;
}

function nameKey(name) {
  return normalizePlayerName(name).toLocaleLowerCase('ru');
}

function emptySession(storageStatus) {
  return { profiles: [], activeProfileId: null, storageStatus };
}

export function readProfileSession(getStorage = () => globalThis.localStorage) {
  let raw;
  try {
    raw = getStorage().getItem(profileStorageKey);
  } catch {
    return emptySession('unavailable');
  }
  if (raw === null) return emptySession('ready');
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== profileFormatVersion || !Array.isArray(data.profiles))
      throw new Error('Invalid profile data');
    const ids = new Set();
    const names = new Set();
    const profiles = data.profiles.map((profile) => {
      if (
        !profile ||
        typeof profile.id !== 'string' ||
        !profile.id ||
        typeof profile.name !== 'string' ||
        validatePlayerName(profile.name)
      )
        throw new Error('Invalid profile');
      const name = normalizePlayerName(profile.name);
      if (ids.has(profile.id) || names.has(nameKey(name))) throw new Error('Duplicate profile');
      ids.add(profile.id);
      names.add(nameKey(name));
      return { id: profile.id, name };
    });
    return {
      profiles,
      activeProfileId: ids.has(data.activeProfileId) ? data.activeProfileId : null,
      storageStatus: 'ready',
    };
  } catch {
    // Preserve the original saved value. New profiles can still be used in memory.
    return emptySession('invalid');
  }
}

function createPlayerId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return [...globalThis.crypto.getRandomValues(new Uint32Array(4))]
    .map((value) => value.toString(16))
    .join('-');
}

export function enterProfile(session, rawName, createId = createPlayerId) {
  const error = validatePlayerName(rawName);
  if (error) return { session, error };
  const name = normalizePlayerName(rawName);
  const existing = session.profiles.find((profile) => nameKey(profile.name) === nameKey(name));
  if (existing) return { session: { ...session, activeProfileId: existing.id }, error: null };
  const profile = { id: createId(), name };
  return {
    session: { ...session, profiles: [...session.profiles, profile], activeProfileId: profile.id },
    error: null,
  };
}

export function chooseProfile(session, id) {
  return session.profiles.some((profile) => profile.id === id)
    ? { ...session, activeProfileId: id }
    : session;
}

export function saveProfileSession(session, getStorage = () => globalThis.localStorage) {
  if (session.storageStatus !== 'ready') return session;
  try {
    getStorage().setItem(
      profileStorageKey,
      JSON.stringify({
        version: profileFormatVersion,
        profiles: session.profiles,
        activeProfileId: session.activeProfileId,
      }),
    );
    return session;
  } catch {
    return { ...session, storageStatus: 'unavailable' };
  }
}
