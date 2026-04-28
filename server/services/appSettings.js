import db from '../db.js';

function cloneValue(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => cloneValue(item));
  if (typeof value === 'object') return { ...value };
  return value;
}

export function getRawSetting(key) {
  return db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key)?.value;
}

export function setRawSetting(key, value) {
  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(key, String(value ?? ''));
}

export function getJsonSetting(key, fallback) {
  const raw = getRawSetting(key);
  if (!raw) return cloneValue(fallback);

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (Array.isArray(fallback)) {
        return Array.isArray(parsed) ? parsed : cloneValue(fallback);
      }
      if (fallback && typeof fallback === 'object' && !Array.isArray(fallback)) {
        return { ...fallback, ...parsed };
      }
    }
    return parsed;
  } catch {
    return cloneValue(fallback);
  }
}

export function setJsonSetting(key, value) {
  setRawSetting(key, JSON.stringify(value ?? {}));
}

export function deleteSetting(key) {
  db.prepare('DELETE FROM app_settings WHERE key = ?').run(key);
}
