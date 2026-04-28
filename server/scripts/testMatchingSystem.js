import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const cwd = process.cwd();
const sourcePath = path.resolve(cwd, process.argv[2] || 'friendshrimp.db');
const targetPath = path.resolve(cwd, process.argv[3] || `friendshrimp.test-${Date.now()}.db`);
const cycleCount = Math.max(1, Number(process.argv[4] || 12));

if (!fs.existsSync(sourcePath)) {
  console.error(`Source database not found: ${sourcePath}`);
  process.exit(1);
}

const backup = spawnSync('sqlite3', [sourcePath, `.backup ${targetPath}`], {
  cwd,
  encoding: 'utf8',
});

if (backup.status !== 0) {
  console.error(backup.stderr || backup.stdout || 'sqlite3 backup failed');
  process.exit(1);
}

process.env.FRIENDSHRIMP_DB_PATH = targetPath;

const [{ default: db }, matchingSystem] = await Promise.all([
  import('../db.js'),
  import('../services/matchingSystem.js'),
]);

matchingSystem.updateMatchingSystemConfig({
  enabled: true,
  runner_interval_seconds: 5,
  min_shrimp_jump_seconds: 5,
  max_shrimp_jump_seconds: 30,
});

const users = db
  .prepare(
    `SELECT u.id, u.name, u.is_admin
     FROM users u
     ORDER BY u.id ASC`
  )
  .all();

const firstMatchCycle = new Map();
const cycleSummaries = [];

for (let cycle = 1; cycle <= cycleCount; cycle += 1) {
  const result = await matchingSystem.runMatchingHeartbeat({ reason: `test_cycle_${cycle}` });

  users.forEach((user) => {
    const profile = matchingSystem.__matchingDebug.getUserProfile(user.id);
    if (!profile || user.is_admin) return;
    const readiness = matchingSystem.__matchingDebug.normalizeReadiness(profile, matchingSystem.getMatchingSystemConfig());
    const liveLoad = matchingSystem.__matchingDebug.getUserLiveLoad(user.id);
    if (readiness.should_start_matching && liveLoad.total > 0 && !firstMatchCycle.has(user.id)) {
      firstMatchCycle.set(user.id, cycle);
    }
  });

  cycleSummaries.push({
    cycle,
    ...(result.summary || {}),
    snapshot: result.snapshot,
  });

  db.prepare(
    `UPDATE matches
     SET next_heartbeat_at = datetime('now', '-1 second')
     WHERE status = 'chatting'`
  ).run();
}

const candidateUsers = users
  .filter((user) => !user.is_admin)
  .map((user) => {
    const profile = matchingSystem.__matchingDebug.getUserProfile(user.id);
    if (!profile) return null;
    const readiness = matchingSystem.__matchingDebug.normalizeReadiness(profile, matchingSystem.getMatchingSystemConfig());
    const liveLoad = matchingSystem.__matchingDebug.getUserLiveLoad(user.id);
    return {
      id: user.id,
      name: user.name,
      readiness: readiness.score || 0,
      eligible: Boolean(readiness.should_start_matching),
      openMatches: liveLoad.total,
      chatting: liveLoad.chatting,
      invited: liveLoad.invited,
      connected: liveLoad.connected,
      firstMatchCycle: firstMatchCycle.get(user.id) || null,
    };
  })
  .filter(Boolean);

const eligibleUsers = candidateUsers.filter((user) => user.eligible);
const stillUnmatched = eligibleUsers.filter((user) => user.openMatches === 0);
const invitedCount = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'invited'").get().c;
const connectedCount = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'connected'").get().c;
const rejectedCount = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'rejected'").get().c;
const chattingCount = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'chatting'").get().c;
const avgJumpRow = db.prepare("SELECT AVG(shrimp_jump_seconds) as avg_jump FROM matches WHERE status = 'chatting'").get();

const summary = {
  sourcePath,
  targetPath,
  cycleCount,
  eligibleUsers: eligibleUsers.length,
  eligibleUsersMatched: eligibleUsers.length - stillUnmatched.length,
  eligibleUsersUnmatched: stillUnmatched.length,
  unmatchedUsers: stillUnmatched.map((user) => user.name),
  invitedCount,
  connectedCount,
  rejectedCount,
  chattingCount,
  averageShrimpJumpSeconds: Number(avgJumpRow?.avg_jump || 0).toFixed(2),
  firstMatchCycles: candidateUsers
    .filter((user) => user.firstMatchCycle !== null)
    .map((user) => ({ name: user.name, cycle: user.firstMatchCycle })),
  users: candidateUsers,
  cycleSummaries,
};

console.log(JSON.stringify(summary, null, 2));
