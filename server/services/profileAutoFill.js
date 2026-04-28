const AUTO_MODE = 'auto';
const MANUAL_MODE = 'manual';

function normalizeMode(value) {
  return value === MANUAL_MODE ? MANUAL_MODE : AUTO_MODE;
}

function isPrivateIp(ip) {
  return (
    !ip ||
    ip === '::1' ||
    ip === '127.0.0.1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('172.16.') ||
    ip.startsWith('172.17.') ||
    ip.startsWith('172.18.') ||
    ip.startsWith('172.19.') ||
    ip.startsWith('172.2') ||
    ip.startsWith('fc') ||
    ip.startsWith('fd')
  );
}

export function getProfileModes(user = {}) {
  return {
    bio: normalizeMode(user.bio_mode),
    city: normalizeMode(user.city_mode),
    occupation: normalizeMode(user.occupation_mode),
  };
}

function buildAutoBio({ currentBio = '', summary = '', city = '', occupation = '', interests = [] }) {
  const segments = [];
  const trimmedBio = String(currentBio || '').trim();
  const trimmedSummary = String(summary || '').trim();

  if (trimmedSummary) segments.push(trimmedSummary);
  if (city || occupation) {
    segments.push([city, occupation].filter(Boolean).join(' · '));
  }
  if (interests.length > 0) {
    segments.push(`最近常聊 ${interests.slice(0, 3).join('、')}`);
  }
  if (trimmedBio && !segments.includes(trimmedBio)) {
    segments.push(trimmedBio);
  }

  return segments.join(' / ').slice(0, 120);
}

function extractClientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '')
    .split(',')
    .map((item) => item.trim())
    .find(Boolean);
  const rawIp = forwarded || req.ip || req.socket?.remoteAddress || '';
  return rawIp.replace('::ffff:', '').trim();
}

export async function guessCityFromRequest(req) {
  const ip = extractClientIp(req);
  if (isPrivateIp(ip)) return '';

  try {
    const response = await fetch(`https://ipapi.co/${ip}/json/`);
    if (!response.ok) return '';
    const data = await response.json();
    return String(data.city || '').trim();
  } catch (error) {
    console.error('City guess failed:', error);
    return '';
  }
}

export async function resolveAutoProfileFields({ user, agent, profile = {}, profileModes = {}, req }) {
  const modes = {
    ...getProfileModes(user),
    ...Object.fromEntries(
      Object.entries(profileModes || {}).map(([key, value]) => [key, normalizeMode(value)])
    ),
  };

  const interests = JSON.parse(user.interests || '[]');
  const traits = JSON.parse(agent?.personality_traits || '{}');

  let nextCity = String(profile.city ?? user.city ?? '').trim();
  let nextOccupation = String(profile.occupation ?? user.occupation ?? '').trim();
  let nextBio = String(profile.bio ?? user.bio ?? '').trim();

  if (modes.city === AUTO_MODE && !nextCity && req) {
    nextCity = await guessCityFromRequest(req);
  }

  if (modes.bio === AUTO_MODE) {
    nextBio = buildAutoBio({
      currentBio: nextBio,
      summary: traits.summary || '',
      city: nextCity,
      occupation: nextOccupation,
      interests,
    });
  }

  return {
    bio: nextBio,
    city: nextCity,
    occupation: nextOccupation,
    profileModes: modes,
  };
}
