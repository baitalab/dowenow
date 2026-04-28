import Database from 'better-sqlite3';
import { dirname, isAbsolute, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const configuredDbPath = process.env.FRIENDSHRIMP_DB_PATH || process.env.DB_PATH || 'friendshrimp.db';
const resolvedDbPath = isAbsolute(configuredDbPath)
  ? configuredDbPath
  : resolve(join(__dirname, '..'), configuredDbPath);
const db = new Database(resolvedDbPath);

function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((item) => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    bio TEXT DEFAULT '',
    interests TEXT DEFAULT '[]',
    social_preference TEXT DEFAULT 'similar',
    subscription_status TEXT DEFAULT 'free',
    connection_limit INTEGER DEFAULT 5,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ai_agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    personality_traits TEXT DEFAULT '{}',
    communication_style TEXT DEFAULT '{"formality":0.5,"directness":0.5,"emotionality":0.5}',
    learning_progress INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS agent_match_turns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    round_index INTEGER NOT NULL,
    strategy_payload TEXT DEFAULT '{}',
    evaluation_payload TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (match_id) REFERENCES matches(id)
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL,
    user2_id INTEGER NOT NULL,
    match_rate INTEGER DEFAULT 0,
    match_reason TEXT DEFAULT '',
    heat INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    user1_accepted INTEGER DEFAULT 0,
    user2_accepted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user1_id) REFERENCES users(id),
    FOREIGN KEY (user2_id) REFERENCES users(id),
    UNIQUE(user1_id, user2_id)
  );

  CREATE TABLE IF NOT EXISTS agent_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    sender_user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (match_id) REFERENCES matches(id),
    FOREIGN KEY (sender_user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS direct_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    sender_user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (match_id) REFERENCES matches(id),
    FOREIGN KEY (sender_user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS email_verification_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL,
    code TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    consumed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    feature TEXT NOT NULL,
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    model TEXT,
    estimated INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ai_audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    feature TEXT NOT NULL,
    model TEXT,
    endpoint TEXT,
    request_payload TEXT DEFAULT '{}',
    response_payload TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

ensureColumn('matches', 'match_reason', "TEXT DEFAULT ''");
ensureColumn('users', 'is_admin', 'INTEGER DEFAULT 0');
ensureColumn('users', 'gender', "TEXT DEFAULT ''");
ensureColumn('users', 'public_id', 'TEXT');
ensureColumn('users', 'shrimp_id', "TEXT DEFAULT ''");
ensureColumn('users', 'shrimp_id_updated_at', 'TEXT');
ensureColumn('users', 'city', "TEXT DEFAULT ''");
ensureColumn('users', 'occupation', "TEXT DEFAULT ''");
ensureColumn('users', 'tag_prefs', "TEXT DEFAULT '{\"city\":true,\"gender\":true,\"occupation\":true,\"interest\":true}'");
ensureColumn('users', 'allow_matching', 'INTEGER DEFAULT 1');
ensureColumn('users', 'avatar_id', "TEXT DEFAULT ''");
ensureColumn('users', 'avatar_source', "TEXT DEFAULT 'ai'");
ensureColumn('users', 'bio_mode', "TEXT DEFAULT 'auto'");
ensureColumn('users', 'city_mode', "TEXT DEFAULT 'auto'");
ensureColumn('users', 'occupation_mode', "TEXT DEFAULT 'auto'");
ensureColumn('users', 'is_guest', 'INTEGER DEFAULT 0');
ensureColumn('users', 'guest_expires_at', 'TEXT');
ensureColumn('users', 'guest_message_limit', 'INTEGER DEFAULT 0');
ensureColumn('users', 'guest_message_count', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'user1_note', "TEXT DEFAULT ''");
ensureColumn('matches', 'user2_note', "TEXT DEFAULT ''");
ensureColumn('ai_agents', 'progress_dimensions', "TEXT DEFAULT '[]'");
ensureColumn('ai_agents', 'persona_card', "TEXT DEFAULT '{}'");
ensureColumn('ai_agents', 'matching_readiness', "TEXT DEFAULT '{}'");
ensureColumn('ai_agents', 'persona_refreshed_at', 'TEXT');
ensureColumn('ai_agents', 'readiness_refreshed_at', 'TEXT');
ensureColumn('ai_agents', 'matching_triggered_at', 'TEXT');
ensureColumn('matches', 'strategy_state', "TEXT DEFAULT '{}'");
ensureColumn('matches', 'decision_state', "TEXT DEFAULT '{}'");
ensureColumn('matches', 'conversation_summary', "TEXT DEFAULT ''");
ensureColumn('matches', 'round_count', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'continue_score', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'last_processed_at', 'TEXT');
ensureColumn('matches', 'affinity_score', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'value_alignment', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'lifestyle_alignment', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'boundary_risk', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'fatigue_score', 'INTEGER DEFAULT 0');
ensureColumn('matches', 'shrimp_jump_seconds', 'INTEGER DEFAULT 5');
ensureColumn('matches', 'next_heartbeat_at', 'TEXT');
ensureColumn('matches', 'last_heartbeat_reason', "TEXT DEFAULT ''");
ensureColumn('matches', 'last_state_change_at', 'TEXT');
ensureColumn('ai_agents', 'relational_profile', "TEXT DEFAULT '{}'");

// Backfill public_id for existing rows that don't have one
function generatePublicId() {
  // 11-digit numeric id, first digit 1-9 to avoid leading zero
  let id = String(Math.floor(Math.random() * 9) + 1);
  for (let i = 0; i < 10; i += 1) {
    id += String(Math.floor(Math.random() * 10));
  }
  return id;
}

function ensureUniquePublicId() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = generatePublicId();
    const exists = db.prepare('SELECT id FROM users WHERE public_id = ?').get(candidate);
    if (!exists) return candidate;
  }
  throw new Error('Failed to generate unique public_id');
}

const usersMissingPublicId = db.prepare("SELECT id FROM users WHERE public_id IS NULL OR public_id = ''").all();
for (const row of usersMissingPublicId) {
  db.prepare('UPDATE users SET public_id = ? WHERE id = ?').run(ensureUniquePublicId(), row.id);
}

try {
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_public_id ON users(public_id)');
} catch (e) {
  // ignore — index creation may fail if duplicates exist
}

try {
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_shrimp_id ON users(shrimp_id) WHERE shrimp_id IS NOT NULL AND shrimp_id != ''");
} catch (e) {
  // ignore — partial index creation may fail on malformed legacy data
}

function sanitizeShrimpId(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
}

function isValidShrimpId(value) {
  return /^[a-z0-9_]{4,20}$/.test(String(value || ''));
}

function isShrimpIdAvailable(value, excludeUserId = null) {
  const shrimpId = sanitizeShrimpId(value);
  if (!shrimpId) return true;

  const row = excludeUserId
    ? db.prepare('SELECT id FROM users WHERE shrimp_id = ? AND id != ?').get(shrimpId, excludeUserId)
    : db.prepare('SELECT id FROM users WHERE shrimp_id = ?').get(shrimpId);
  return !row;
}

function listExpiredGuestIds() {
  return db
    .prepare(
      `SELECT id
       FROM users
       WHERE is_guest = 1
         AND guest_expires_at IS NOT NULL
         AND guest_expires_at <= datetime('now')`
    )
    .all()
    .map((row) => row.id);
}

function deleteGuestUser(userId) {
  db.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM ai_agents WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM ai_usage_logs WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM ai_audit_logs WHERE user_id = ?').run(userId);
  db.prepare(
    `DELETE FROM email_verification_codes
     WHERE email IN (SELECT email FROM users WHERE id = ?)`
  ).run(userId);
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
}

function purgeExpiredGuests() {
  const expiredIds = listExpiredGuestIds();
  expiredIds.forEach((userId) => deleteGuestUser(userId));
  return expiredIds.length;
}

export {
  ensureUniquePublicId,
  sanitizeShrimpId,
  isValidShrimpId,
  isShrimpIdAvailable,
  purgeExpiredGuests,
  deleteGuestUser,
  resolvedDbPath as dbPath,
};

const namedAdmin = db.prepare("SELECT id FROM users WHERE name = 'admin' LIMIT 1").get();
if (namedAdmin) {
  db.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(namedAdmin.id);
}

purgeExpiredGuests();

export default db;
