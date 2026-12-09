const PREFIX = 'tikker.desk.published';

export function deskPublishedKey(userId) {
  return userId ? `${PREFIX}.${userId}` : null;
}

export function readDeskPublished(userId) {
  const key = deskPublishedKey(userId);
  if (!key) return null;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeDeskPublished(userId, signalId) {
  const key = deskPublishedKey(userId);
  if (!key || !signalId) return;
  try {
    sessionStorage.setItem(key, String(signalId));
  } catch {
    /* storage unavailable */
  }
}

export function clearDeskPublished(userId) {
  const key = deskPublishedKey(userId);
  if (!key) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

/** Removes every desk id, including the old unscoped key, so logout cannot leak it to the next user. */
export function clearAllDeskPublished() {
  try {
    const keys = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key === PREFIX || key?.startsWith(`${PREFIX}.`)) keys.push(key);
    }
    keys.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    /* storage unavailable */
  }
}
