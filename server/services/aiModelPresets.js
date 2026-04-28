import db from '../db.js';

const ACTIVE_PRESET_KEY = 'active_ai_model_preset';
const LOCAL_OPENAI_BASE_URL = process.env.LOCAL_OPENAI_BASE_URL || 'http://192.168.2.5:1234/v1';

function buildPresetCatalog() {
  return [
    {
      id: 'doubao-seed-2-0-lite',
      label: 'Doubao Seed 2.0 Lite',
      provider: 'ark',
      model: 'doubao-seed-2-0-lite-260215',
      endpoint: 'chat_completions',
      path: '/chat/completions',
      baseUrl: String(process.env.ARK_BASE_URL || '').trim(),
      apiKey: String(process.env.ARK_API_KEY || '').trim(),
      requiresApiKey: true,
      supportsModelDiscovery: false,
    },
    {
      id: 'doubao-seed-2-0-mini',
      label: 'Doubao Seed 2.0 Mini',
      provider: 'ark',
      model: 'doubao-seed-2-0-mini-260215',
      endpoint: 'responses',
      path: '/responses',
      baseUrl: String(process.env.ARK_BASE_URL || '').trim(),
      apiKey: String(process.env.ARK_API_KEY || '').trim(),
      requiresApiKey: true,
      supportsModelDiscovery: false,
    },
    {
      id: 'local-openai-auto',
      label: '本地 OpenAI 兼容模型',
      provider: 'openai-compatible',
      model: '',
      modelLabel: '自动发现',
      endpoint: 'chat_completions',
      path: '/chat/completions',
      modelsPath: '/models',
      baseUrl: LOCAL_OPENAI_BASE_URL,
      apiKey: String(process.env.LOCAL_OPENAI_API_KEY || '').trim(),
      requiresApiKey: false,
      supportsModelDiscovery: true,
    },
  ];
}

function clonePreset(preset, { includeSecrets = false } = {}) {
  if (!preset) return null;

  const next = {
    id: preset.id,
    label: preset.label,
    provider: preset.provider,
    model: preset.model,
    modelLabel: preset.modelLabel || preset.model || '',
    endpoint: preset.endpoint,
    path: preset.path,
    modelsPath: preset.modelsPath || '',
    baseUrl: preset.baseUrl,
    requiresApiKey: Boolean(preset.requiresApiKey),
    supportsModelDiscovery: Boolean(preset.supportsModelDiscovery),
    configured: isPresetConfigured(preset),
    authConfigured: preset.requiresApiKey ? Boolean(String(preset.apiKey || '').trim()) : true,
  };

  if (includeSecrets) {
    next.apiKey = String(preset.apiKey || '').trim();
  }

  return next;
}

function findPresetRecord(id) {
  return buildPresetCatalog().find((preset) => preset.id === id) || null;
}

function isPresetConfigured(preset) {
  if (!preset) return false;
  if (!String(preset.baseUrl || '').trim()) return false;
  if (preset.requiresApiKey && !String(preset.apiKey || '').trim()) return false;
  return true;
}

export function listAiModelPresets() {
  return buildPresetCatalog().map((preset) => clonePreset(preset));
}

export function getAiModelPreset(id) {
  return clonePreset(findPresetRecord(id));
}

export function getAiModelPresetRecord(id) {
  return clonePreset(findPresetRecord(id), { includeSecrets: true });
}

export function getDefaultAiModelPresetId() {
  const catalog = buildPresetCatalog();
  const envMatch = catalog.find((preset) => preset.model && preset.model === process.env.ARK_MODEL);
  return envMatch?.id || catalog[0]?.id || '';
}

export function getDefaultAiModelPreset() {
  return getAiModelPreset(getDefaultAiModelPresetId());
}

export function getDefaultAiModelPresetRecord() {
  return getAiModelPresetRecord(getDefaultAiModelPresetId());
}

export function getActiveAiModelPresetId() {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(ACTIVE_PRESET_KEY);
  const presetId = String(row?.value || '').trim();
  return findPresetRecord(presetId)?.id || getDefaultAiModelPresetId();
}

export function getActiveAiModelPreset() {
  return getAiModelPreset(getActiveAiModelPresetId());
}

export function getActiveAiModelPresetRecord() {
  return getAiModelPresetRecord(getActiveAiModelPresetId());
}

export function setActiveAiModelPreset(id) {
  const preset = findPresetRecord(id);
  if (!preset) {
    throw new Error('UNKNOWN_AI_MODEL_PRESET');
  }

  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(ACTIVE_PRESET_KEY, preset.id);

  return clonePreset(preset);
}

