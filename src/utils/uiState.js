const defaultUiState = {
  lastSelectedMatchId: null,
  lastSeenMessageAtByMatch: {},
  profileSnapshot: {
    bio: '',
    interests: '[]',
  },
  profileSeen: {
    bio: '',
    interests: '[]',
  },
};

function getStorageKey(userId) {
  return `friendshrimp-ui-state-${userId || 'guest'}`;
}

export function loadUiState(userId) {
  if (!userId) return { ...defaultUiState };

  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return { ...defaultUiState };
    const parsed = JSON.parse(raw);
    return {
      ...defaultUiState,
      ...parsed,
      lastSeenMessageAtByMatch: {
        ...defaultUiState.lastSeenMessageAtByMatch,
        ...(parsed?.lastSeenMessageAtByMatch || {}),
      },
      profileSnapshot: {
        ...defaultUiState.profileSnapshot,
        ...(parsed?.profileSnapshot || {}),
      },
      profileSeen: {
        ...defaultUiState.profileSeen,
        ...(parsed?.profileSeen || {}),
      },
    };
  } catch {
    return { ...defaultUiState };
  }
}

export function saveUiState(userId, nextState) {
  if (!userId) return;
  localStorage.setItem(getStorageKey(userId), JSON.stringify(nextState));
  window.dispatchEvent(
    new CustomEvent('friendshrimp-ui-state-changed', {
      detail: { userId, nextState },
    })
  );
}

export function getInterestSignature(interests = []) {
  return JSON.stringify([...(Array.isArray(interests) ? interests : [])].sort());
}

export function syncProfileUiState(userId, profile) {
  const current = loadUiState(userId);
  const bio = String(profile?.bio || '').trim();
  const interests = getInterestSignature(profile?.interests || []);

  const next = { ...current };
  const hasSnapshot = current.profileSnapshot.bio !== '' || current.profileSnapshot.interests !== '[]';

  if (!hasSnapshot) {
    next.profileSnapshot = { bio, interests };
    next.profileSeen = { bio, interests };
  } else {
    next.profileSnapshot = { bio, interests };
  }

  saveUiState(userId, next);
  return next;
}

export function markProfileNotificationSeen(userId, type) {
  const current = loadUiState(userId);
  const next = {
    ...current,
    profileSeen: {
      ...current.profileSeen,
      ...(type === 'bio' ? { bio: current.profileSnapshot.bio } : {}),
      ...(type === 'interests' ? { interests: current.profileSnapshot.interests } : {}),
    },
  };
  saveUiState(userId, next);
  return next;
}

export function markMatchSeen(userId, matchId, seenAt) {
  const current = loadUiState(userId);
  const next = {
    ...current,
    lastSelectedMatchId: matchId || current.lastSelectedMatchId,
    lastSeenMessageAtByMatch: {
      ...current.lastSeenMessageAtByMatch,
      ...(matchId ? { [matchId]: seenAt || new Date().toISOString() } : {}),
    },
  };
  saveUiState(userId, next);
  return next;
}

export function setLastSelectedMatchId(userId, matchId) {
  const current = loadUiState(userId);
  const next = {
    ...current,
    lastSelectedMatchId: matchId || null,
  };
  saveUiState(userId, next);
  return next;
}

export function getUnreadConnections(connections = [], userId) {
  const state = loadUiState(userId);
  return connections.filter((item) => {
    const lastMessage = item?.lastMessage;
    if (!lastMessage?.created_at) return false;
    if (String(lastMessage.sender_user_id) === String(userId)) return false;
    const seenAt = state.lastSeenMessageAtByMatch[item.matchId];
    return !seenAt || new Date(lastMessage.created_at).getTime() > new Date(seenAt).getTime();
  });
}
