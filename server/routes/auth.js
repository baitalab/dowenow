import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db, {
  purgeExpiredGuests,
  ensureUniquePublicId,
  isShrimpIdAvailable,
  isValidShrimpId,
  sanitizeShrimpId,
} from '../db.js';
import authMiddleware from '../middleware/auth.js';
import { sendVerificationEmail } from '../services/email.js';
import { validateAnimalAvatarId } from '../services/animalAvatar.js';
import { getProfileModes, resolveAutoProfileFields } from '../services/profileAutoFill.js';

const DEFAULT_TAG_PREFS = { city: true, gender: true, occupation: true, interest: true };

function parseTagPrefs(raw) {
  try {
    const parsed = JSON.parse(raw || '{}');
    return { ...DEFAULT_TAG_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_TAG_PREFS };
  }
}

const router = Router();
const CODE_EXPIRE_MINUTES = 10;
const RESEND_INTERVAL_SECONDS = 60;
const SHRIMP_ID_COOLDOWN_DAYS = 14;
const GUEST_EXPIRE_HOURS = 1;
const GUEST_MESSAGE_LIMIT = 3;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function createVerificationCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function consumeVerificationCode(email, purpose, code) {
  const row = db
    .prepare(
      `SELECT *
       FROM email_verification_codes
       WHERE email = ?
         AND purpose = ?
         AND code = ?
         AND consumed_at IS NULL
         AND expires_at > datetime('now')
       ORDER BY created_at DESC, id DESC
       LIMIT 1`
    )
    .get(email, purpose, code);

  if (!row) return false;

  db.prepare('UPDATE email_verification_codes SET consumed_at = datetime(\'now\') WHERE id = ?').run(row.id);
  return true;
}

function getLatestActiveCode(email, purpose) {
  return db
    .prepare(
      `SELECT *
       FROM email_verification_codes
       WHERE email = ?
         AND purpose = ?
         AND consumed_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT 1`
    )
    .get(email, purpose);
}

function sendCodeResponseMessage(purpose) {
  return purpose === 'reset_password' ? '重置验证码已发送' : '注册验证码已发送';
}

function genericResetCodeMessage() {
  return '如果该邮箱已注册，验证码将在几分钟内发送，请注意查收';
}

function toClientUser(user) {
  const { password_hash, ...safeUser } = user;
  const interests = JSON.parse(safeUser.interests || '[]');
  const tagPrefs = parseTagPrefs(safeUser.tag_prefs);

  return {
    ...safeUser,
    interests,
    socialPreference: safeUser.social_preference,
    isAdmin: Boolean(safeUser.is_admin),
    publicId: safeUser.public_id || '',
    shrimpId: safeUser.shrimp_id || '',
    shrimpIdUpdatedAt: safeUser.shrimp_id_updated_at || '',
    gender: safeUser.gender || '',
    city: safeUser.city || '',
    occupation: safeUser.occupation || '',
    avatarId: safeUser.avatar_id || '',
    avatarSource: safeUser.avatar_source || 'ai',
    profileModes: getProfileModes(safeUser),
    tagPrefs,
    allowMatching: Boolean(safeUser.allow_matching),
    isGuest: Boolean(safeUser.is_guest),
    guestExpiresAt: safeUser.guest_expires_at || null,
    guestMessageLimit: safeUser.guest_message_limit || 0,
    guestMessageCount: safeUser.guest_message_count || 0,
    profile: {
      bio: safeUser.bio || '',
      interests,
      city: safeUser.city || '',
      occupation: safeUser.occupation || '',
      gender: safeUser.gender || '',
    },
  };
}

function buildGuestProfile() {
  return {
    name: '展台访客',
    bio: '先用几句话看看虾是怎么理解你、怎么接话的。',
    city: '上海',
    occupation: '产品策展人',
    interests: ['科技叙事', '城市漫游', '未来办公'],
    gender: '',
    avatarId: 'otter',
  };
}

function canUpdateShrimpId(user, nextShrimpId) {
  const currentShrimpId = String(user?.shrimp_id || '').trim().toLowerCase();
  const targetShrimpId = sanitizeShrimpId(nextShrimpId);
  if (currentShrimpId === targetShrimpId) {
    return { ok: true, nextShrimpId: targetShrimpId };
  }

  if (targetShrimpId && !isValidShrimpId(targetShrimpId)) {
    return {
      ok: false,
      message: '虾号需为 4-20 位，只能包含小写字母、数字或下划线',
    };
  }

  if (targetShrimpId && !isShrimpIdAvailable(targetShrimpId, user.id)) {
    return { ok: false, message: '该虾号已被占用' };
  }

  if (!user?.shrimp_id_updated_at) {
    return { ok: true, nextShrimpId: targetShrimpId, shouldStamp: currentShrimpId !== targetShrimpId };
  }

  const diff = Date.now() - new Date(`${user.shrimp_id_updated_at}Z`).getTime();
  const cooldownMs = SHRIMP_ID_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  if (Number.isFinite(diff) && diff < cooldownMs) {
    const remainingDays = Math.ceil((cooldownMs - diff) / (24 * 60 * 60 * 1000));
    return {
      ok: false,
      message: `虾号 ${SHRIMP_ID_COOLDOWN_DAYS} 天只能修改一次，还需等待 ${remainingDays} 天`,
    };
  }

  return { ok: true, nextShrimpId: targetShrimpId, shouldStamp: currentShrimpId !== targetShrimpId };
}

async function hydrateAutoProfileFields(userId, req) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return null;
  if (user.is_guest) return user;

  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
  const autoFields = await resolveAutoProfileFields({ user, agent, req });

  if (
    autoFields.bio !== (user.bio || '') ||
    autoFields.city !== (user.city || '') ||
    autoFields.occupation !== (user.occupation || '') ||
    autoFields.profileModes.bio !== user.bio_mode ||
    autoFields.profileModes.city !== user.city_mode ||
    autoFields.profileModes.occupation !== user.occupation_mode
  ) {
    db.prepare(
      `UPDATE users
       SET bio = ?, city = ?, occupation = ?, bio_mode = ?, city_mode = ?, occupation_mode = ?
       WHERE id = ?`
    ).run(
      autoFields.bio,
      autoFields.city,
      autoFields.occupation,
      autoFields.profileModes.bio,
      autoFields.profileModes.city,
      autoFields.profileModes.occupation,
      userId
    );
  }

  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

router.get('/check-email', (req, res) => {
  purgeExpiredGuests();
  const email = String(req.query?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res.json({ success: true, data: { valid: false } });
  }
  res.json({ success: true, data: { valid: true } });
});

router.post('/send-code', async (req, res) => {
  purgeExpiredGuests();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const purpose = req.body?.purpose === 'reset_password' ? 'reset_password' : 'register';

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: '请输入有效邮箱' });
  }

  const userExists = Boolean(db.prepare('SELECT id FROM users WHERE email = ?').get(email));
  if (purpose === 'register' && userExists) {
    return res.status(400).json({ message: '该邮箱已注册' });
  }

  if (purpose === 'reset_password' && !userExists) {
    return res.json({ success: true, data: { message: genericResetCodeMessage() } });
  }

  const latest = getLatestActiveCode(email, purpose);
  if (latest) {
    const diffSeconds = Math.floor((Date.now() - new Date(`${latest.created_at}Z`).getTime()) / 1000);
    if (diffSeconds < RESEND_INTERVAL_SECONDS) {
      return res.status(429).json({ message: `请在 ${RESEND_INTERVAL_SECONDS - diffSeconds} 秒后重试` });
    }
  }

  const code = createVerificationCode();

  db.prepare(
    `INSERT INTO email_verification_codes (email, purpose, code, expires_at)
     VALUES (?, ?, ?, datetime('now', ?))`
  ).run(email, purpose, code, `+${CODE_EXPIRE_MINUTES} minutes`);

  try {
    await sendVerificationEmail({ email, code, purpose });
    res.json({
      success: true,
      data: { message: purpose === 'reset_password' ? genericResetCodeMessage() : sendCodeResponseMessage(purpose) },
    });
  } catch (error) {
    console.error('Send verification email failed:', error);
    if (error.message === 'SMTP_NOT_CONFIGURED') {
      return res.status(503).json({ message: '邮件服务尚未配置，暂时无法发送验证码' });
    }
    res.status(500).json({ message: '验证码发送失败，请稍后再试' });
  }
});

router.post('/register', async (req, res) => {
  purgeExpiredGuests();
  const { name, email, password, verificationCode, gender, shrimpId } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedGender = ['male', 'female', 'other'].includes(gender) ? gender : '';
  const normalizedShrimpId = sanitizeShrimpId(shrimpId);

  if (!name || !normalizedEmail || !password || !verificationCode) {
    return res.status(400).json({ message: '请填写所有字段并完成验证码校验' });
  }

  if (!isValidEmail(normalizedEmail)) {
    return res.status(400).json({ message: '请输入有效邮箱' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(400).json({ message: '该邮箱已注册' });
  }

  if (normalizedShrimpId) {
    if (!isValidShrimpId(normalizedShrimpId)) {
      return res.status(400).json({ message: '虾号需为 4-20 位，只能包含小写字母、数字或下划线' });
    }
    if (!isShrimpIdAvailable(normalizedShrimpId)) {
      return res.status(400).json({ message: '该虾号已被占用' });
    }
  }

  if (!consumeVerificationCode(normalizedEmail, 'register', verificationCode)) {
    return res.status(400).json({ message: '验证码无效或已过期' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const publicId = ensureUniquePublicId();
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, gender, public_id, shrimp_id, shrimp_id_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    name,
    normalizedEmail,
    hash,
    normalizedGender,
    publicId,
    normalizedShrimpId,
    normalizedShrimpId ? new Date().toISOString() : null
  );

  // Auto-create AI agent for user
  db.prepare('INSERT INTO ai_agents (user_id) VALUES (?)').run(result.lastInsertRowid);

  const user = (await hydrateAutoProfileFields(result.lastInsertRowid, req))
    || db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

  res.json({
    success: true,
    data: {
      message: '注册成功',
      token,
      data: toClientUser(user),
    },
  });
});

router.post('/guest', (req, res) => {
  purgeExpiredGuests();

  const profile = buildGuestProfile();
  const guestIdSuffix = crypto.randomBytes(3).toString('hex');
  const guestName = `${profile.name}-${guestIdSuffix}`;
  const guestEmail = `guest_${Date.now()}_${guestIdSuffix}@guest.friendshrimp.local`;
  const passwordHash = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
  const publicId = ensureUniquePublicId();

  const result = db.prepare(
    `INSERT INTO users (
      name, email, password_hash, bio, interests, city, occupation, public_id,
      is_guest, guest_expires_at, guest_message_limit, guest_message_count, allow_matching
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now', ?), ?, 0, 0)`
  ).run(
    guestName,
    guestEmail,
    passwordHash,
    profile.bio,
    JSON.stringify(profile.interests),
    profile.city,
    profile.occupation,
    publicId,
    `+${GUEST_EXPIRE_HOURS} hours`,
    GUEST_MESSAGE_LIMIT
  );
  db.prepare('UPDATE users SET avatar_id = ?, avatar_source = ? WHERE id = ?').run(
    profile.avatarId,
    'manual',
    result.lastInsertRowid
  );

  db.prepare(
    `INSERT INTO ai_agents (
      user_id, personality_traits, communication_style, learning_progress, progress_dimensions, persona_card, matching_readiness, relational_profile
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    result.lastInsertRowid,
    JSON.stringify({
      summary: '喜欢高密度的新鲜信息，也希望关系推进得自然、不冒犯。',
      mbti: 'INTJ',
      values: ['真实表达', '克制边界', '有趣项目'],
    }),
    JSON.stringify({ formality: 0.52, directness: 0.68, emotionality: 0.46 }),
    42,
    JSON.stringify([
      { key: 'identity', progress: 60 },
      { key: 'rhythm', progress: 34 },
      { key: 'interests', progress: 72 },
      { key: 'personality', progress: 48 },
      { key: 'preference', progress: 26 },
    ]),
    JSON.stringify({
      vibe: '理性但不冷，喜欢有方向感的表达',
      momentum: '先观察，再快速进入有效交流',
    }),
    JSON.stringify({ readiness: 38, should_invite: false }),
    JSON.stringify({ worldview_hypothesis: '对长期主义和技术变化有兴趣' })
  );

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, data: { token, data: toClientUser(user) } });
});

router.post('/login', async (req, res) => {
  purgeExpiredGuests();
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: '请填写邮箱和密码' });
  }

  // Support login by email, nickname, shrimp id, and fallback UID.
  const account = String(email).trim();
  const normalizedEmail = account.toLowerCase();
  const normalizedShrimpId = sanitizeShrimpId(account);
  const user = db
    .prepare('SELECT * FROM users WHERE email = ? OR name = ? OR shrimp_id = ? OR public_id = ?')
    .get(normalizedEmail, account, normalizedShrimpId, account);
  if (user?.is_guest) {
    return res.status(403).json({ message: '访客账号仅用于临时体验，请重新进入访客模式或注册正式账号' });
  }
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(400).json({ message: '账号或密码错误' });
  }

  const hydratedUser = (await hydrateAutoProfileFields(user.id, req)) || user;
  const token = jwt.sign({ userId: hydratedUser.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, data: { token, data: toClientUser(hydratedUser) } });
});

router.get('/profile', authMiddleware, async (req, res) => {
  const updated = await hydrateAutoProfileFields(req.userId, req);
  if (!updated) return res.status(404).json({ message: '用户不存在' });
  res.json({ success: true, data: toClientUser(updated) });
});

router.put('/profile', authMiddleware, async (req, res) => {
  const { name, profile, profileModes, socialPreference, tagPrefs, allowMatching, avatarId, avatarSource } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });
  if (user.is_guest) {
    if (avatarId !== undefined) {
      const normalizedAvatarId = String(avatarId || '').trim();
      if (normalizedAvatarId && !validateAnimalAvatarId(normalizedAvatarId)) {
        return res.status(400).json({ message: '头像不存在' });
      }
      const normalizedAvatarSource = avatarSource === 'manual' ? 'manual' : 'ai';
      db.prepare('UPDATE users SET avatar_id = ?, avatar_source = ? WHERE id = ?').run(
        normalizedAvatarId,
        normalizedAvatarSource,
        req.userId
      );
      const updatedGuest = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
      return res.json({ success: true, data: toClientUser(updatedGuest) });
    }
    return res.status(403).json({ message: '访客模式下不能修改这些资料，请注册后继续使用' });
  }
  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(req.userId);

  if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.userId);
  if (profile?.interests) db.prepare('UPDATE users SET interests = ? WHERE id = ?').run(JSON.stringify(profile.interests), req.userId);
  if (profile?.gender !== undefined) {
    const normalizedGender = ['male', 'female', 'other'].includes(profile.gender) ? profile.gender : '';
    db.prepare('UPDATE users SET gender = ? WHERE id = ?').run(normalizedGender, req.userId);
  }
  if (socialPreference) db.prepare('UPDATE users SET social_preference = ? WHERE id = ?').run(socialPreference, req.userId);
  if (tagPrefs && typeof tagPrefs === 'object') {
    const merged = { ...parseTagPrefs(user.tag_prefs), ...tagPrefs };
    db.prepare('UPDATE users SET tag_prefs = ? WHERE id = ?').run(JSON.stringify(merged), req.userId);
  }
  if (allowMatching !== undefined) {
    db.prepare('UPDATE users SET allow_matching = ? WHERE id = ?').run(allowMatching ? 1 : 0, req.userId);
  }
  if (req.body?.shrimpId !== undefined) {
    const decision = canUpdateShrimpId(user, req.body.shrimpId);
    if (!decision.ok) {
      return res.status(400).json({ message: decision.message });
    }

    db.prepare('UPDATE users SET shrimp_id = ?, shrimp_id_updated_at = ? WHERE id = ?').run(
      decision.nextShrimpId,
      decision.shouldStamp ? new Date().toISOString() : user.shrimp_id_updated_at,
      req.userId
    );
  }
  if (avatarId !== undefined) {
    const normalizedAvatarId = String(avatarId || '').trim();
    if (normalizedAvatarId && !validateAnimalAvatarId(normalizedAvatarId)) {
      return res.status(400).json({ message: '头像不存在' });
    }
    const normalizedAvatarSource = avatarSource === 'manual' ? 'manual' : 'ai';
    db.prepare('UPDATE users SET avatar_id = ?, avatar_source = ? WHERE id = ?').run(
      normalizedAvatarId,
      normalizedAvatarSource,
      req.userId
    );
  }

  const autoFields = await resolveAutoProfileFields({
    user: db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId),
    agent,
    profile: {
      bio: profile?.bio,
      city: profile?.city,
      occupation: profile?.occupation,
    },
    profileModes,
    req,
  });

  db.prepare(
    `UPDATE users
     SET bio = ?, city = ?, occupation = ?, bio_mode = ?, city_mode = ?, occupation_mode = ?
     WHERE id = ?`
  ).run(
    autoFields.bio,
    autoFields.city,
    autoFields.occupation,
    autoFields.profileModes.bio,
    autoFields.profileModes.city,
    autoFields.profileModes.occupation,
    req.userId
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  res.json({ success: true, data: toClientUser(updated) });
});

router.put('/change-password', authMiddleware, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '').trim();
  const newPassword = String(req.body?.newPassword || '').trim();

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: '请填写当前密码和新密码' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }

  const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.userId);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }
  const fullUser = db.prepare('SELECT is_guest FROM users WHERE id = ?').get(req.userId);
  if (fullUser?.is_guest) {
    return res.status(403).json({ message: '访客模式下不能修改密码，请注册正式账号' });
  }

  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({ message: '当前密码不正确' });
  }

  if (bcrypt.compareSync(newPassword, user.password_hash)) {
    return res.status(400).json({ message: '新密码不能和当前密码相同' });
  }

  const passwordHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, user.id);

  res.json({ success: true, data: { message: '密码已更新' } });
});

router.post('/clear-ai-profile', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });
  if (user.is_guest) return res.status(403).json({ message: '访客模式下不能清空档案，请注册后继续使用' });

  // Wipe all AI learning state: conversations, personality, interests, inferred profile fields
  db.prepare('DELETE FROM conversations WHERE user_id = ?').run(req.userId);
  db.prepare(
    `UPDATE ai_agents
     SET personality_traits = '{}',
         communication_style = '{"formality":0.5,"directness":0.5,"emotionality":0.5}',
         learning_progress = 0,
         relational_profile = '{}',
         persona_card = '{}',
         matching_readiness = '{}'
     WHERE user_id = ?`
  ).run(req.userId);
  db.prepare(
    `UPDATE users
     SET interests = '[]',
         bio = '',
         city = '',
         occupation = '',
         avatar_id = CASE WHEN avatar_source = 'manual' THEN avatar_id ELSE '' END,
         avatar_source = CASE WHEN avatar_source = 'manual' THEN 'manual' ELSE 'ai' END
     WHERE id = ?`
  ).run(req.userId);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  res.json({ success: true, data: toClientUser(updated) });
});

router.post('/forgot-password/reset', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.verificationCode || '').trim();
  const password = String(req.body?.password || '').trim();

  if (!email || !code || !password) {
    return res.status(400).json({ message: '请填写邮箱、验证码和新密码' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(404).json({ message: '该邮箱尚未注册' });
  }

  if (!consumeVerificationCode(email, 'reset_password', code)) {
    return res.status(400).json({ message: '验证码无效或已过期' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, user.id);

  res.json({ success: true, data: { message: '密码已重置' } });
});

export default router;
