import React, { useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Pagination,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  TextField,
  Typography,
} from '@mui/material';
import { Api, Chat, People, PersonAddAlt1, RefreshRounded, Whatshot } from '@mui/icons-material';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../../i18n/LanguageContext';
import api from '../../services/api';
import AnimalAvatar from '../../components/Avatar/AnimalAvatar';

const StatCard = ({ title, value, icon, color }) => (
  <Card>
    <CardContent sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="caption" color="text.secondary">
            {title}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {value}
          </Typography>
        </Box>
        <Avatar sx={{ bgcolor: `${color}20`, color, width: 48, height: 48 }}>
          {icon}
        </Avatar>
      </Box>
    </CardContent>
  </Card>
);

const emptyEdit = {
  id: null,
  name: '',
  shrimp_id: '',
  email: '',
  bio: '',
  city: '',
  occupation: '',
  gender: '',
  subscription_status: 'free',
  social_preference: 'similar',
  allow_matching: true,
  is_admin: false,
};

const emptyCreate = {
  name: '',
  shrimp_id: '',
  email: '',
  password: '',
  bio: '',
  city: '',
  occupation: '',
  gender: '',
  is_admin: false,
};

const JsonCard = ({ title, data }) => (
  <Card variant="outlined">
    <CardContent sx={{ p: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1.5,
          overflow: 'auto',
          borderRadius: 2,
          bgcolor: 'background.default',
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        {JSON.stringify(data, null, 2)}
      </Box>
    </CardContent>
  </Card>
);

const getReadinessScore = (raw) => {
  if (!raw) return 0;
  if (typeof raw === 'object') return Number(raw.score || 0);

  try {
    return Number(JSON.parse(raw)?.score || 0);
  } catch {
    return 0;
  }
};

const formatUserGender = (gender, t) => {
  if (gender === 'male') return t('auth_gender_male');
  if (gender === 'female') return t('auth_gender_female');
  if (gender === 'other') return t('auth_gender_other');
  return '—';
};

const formatStrategyTurn = (item) => {
  const strategy = item.strategy_payload || {};
  const evaluation = item.evaluation_payload || {};
  const a = strategy.a || {};
  const b = strategy.b || {};
  const lines = [
    `Round ${item.round_index}`,
    `Shared topics: ${(strategy.shared_topics || []).join(' / ') || '—'}`,
    `Future intent: ${strategy.future_intent ?? '—'}`,
    `A: ${a.intent || '—'}${a.should_lead_topic ? ' · lead' : ''}`,
    `B: ${b.intent || '—'}${b.should_lead_topic ? ' · lead' : ''}`,
  ];

  if (evaluation.continue_score !== undefined) {
    lines.push(`Continue: ${evaluation.continue_score} · ${evaluation.decision || '—'} · ${evaluation.trend || '—'}`);
  }

  if (evaluation.summary) {
    lines.push(`Why: ${evaluation.summary}`);
  }

  return lines.join('\n');
};

const TimelineSection = ({ title, items, formatter, emptyLabel }) => (
  <Card variant="outlined">
    <CardContent sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
        {title}
      </Typography>
      <Stack spacing={1.1}>
        {items.length > 0 ? (
          items.map((item) => (
            <Card key={`${title}-${item.id || item.created_at}`} variant="outlined">
              <CardContent sx={{ py: 1.25 }}>
                <Typography variant="caption" color="text.secondary">
                  {item.created_at}
                </Typography>
                <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{formatter(item)}</Typography>
              </CardContent>
            </Card>
          ))
        ) : (
          <Typography color="text.secondary">{emptyLabel}</Typography>
        )}
      </Stack>
    </CardContent>
  </Card>
);

const getAdminMatchStatus = (match, t) => {
  if (match.status === 'connected') {
    return { label: t('match_status_connected'), color: 'success' };
  }

  if (match.status === 'invited') {
    if (match.myAccepted && !match.theirAccepted) {
      return { label: t('match_waiting_them'), color: 'warning' };
    }
    if (!match.myAccepted && match.theirAccepted) {
      return { label: t('match_waiting_you'), color: 'primary' };
    }
    return { label: t('match_status_invited'), color: 'secondary' };
  }

  return { label: t('match_status_chatting'), color: 'default' };
};

const ChatPreviewSection = ({ title, items, emptyLabel, getMine, getName, getContent, getAvatarId }) => (
  <Card variant="outlined">
    <CardContent sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
        {title}
      </Typography>
      {items.length > 0 ? (
        <Stack spacing={1.25}>
          {items.map((item) => {
            const mine = getMine(item);
            const name = getName(item);
            return (
              <Stack
                key={`${title}-${item.id || item.created_at}`}
                direction="row"
                spacing={1.1}
                justifyContent={mine ? 'flex-end' : 'flex-start'}
              >
                {!mine ? <AnimalAvatar avatarId={getAvatarId?.(item) || ''} name={name} size={30} /> : null}
                <Card
                  variant="outlined"
                  sx={{
                    maxWidth: '82%',
                    borderColor: mine ? 'primary.main' : 'divider',
                    bgcolor: mine ? 'primary.main' : 'background.paper',
                    color: mine ? '#fff' : 'text.primary',
                  }}
                >
                  <CardContent sx={{ px: 1.5, py: 1.1, '&:last-child': { pb: 1.1 } }}>
                    <Typography
                      variant="caption"
                      sx={{ color: mine ? 'rgba(255,255,255,0.82)' : 'text.secondary' }}
                    >
                      {name} · {item.created_at?.slice(0, 16) || '—'}
                    </Typography>
                    <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                      {getContent(item)}
                    </Typography>
                  </CardContent>
                </Card>
              </Stack>
            );
          })}
        </Stack>
      ) : (
        <Typography color="text.secondary">{emptyLabel}</Typography>
      )}
    </CardContent>
  </Card>
);

const AgentRoundSection = ({ title, turns, fallbackMessages, detailUser, selectedMatch, emptyLabel }) => {
  const otherUser = selectedMatch?.otherUser || {};
  const buildSpeaker = (isMine, reply) => ({
    isMine,
    reply: String(reply || '').trim(),
    name: isMine ? detailUser?.name : otherUser?.name,
    avatarId: isMine ? detailUser?.avatar_id : otherUser?.avatarId,
  });

  const roundCards = (turns || []).map((turn) => {
    const strategy = turn.strategy_payload || {};
    const evaluation = turn.evaluation_payload || {};
    const sharedTopics = (strategy.shared_topics || []).filter(Boolean);
    const topicLabel = sharedTopics.length > 0 ? sharedTopics.join('、') : '未标注';
    const first = buildSpeaker(Boolean(selectedMatch?.selfIsUser1), strategy.a?.reply);
    const second = buildSpeaker(!selectedMatch?.selfIsUser1, strategy.b?.reply);

    return {
      id: turn.id,
      roundIndex: turn.round_index,
      topicLabel,
      summary: evaluation.summary || strategy.summary || selectedMatch?.reason || '',
      trend: evaluation.trend || '',
      decision: evaluation.decision || '',
      speakers: [first, second].filter((item) => item.reply),
    };
  });

  return (
    <Card variant="outlined">
      <CardContent sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
          {title}
        </Typography>
        {roundCards.length > 0 ? (
          <Stack spacing={1.5}>
            {roundCards.map((round) => (
              <Card key={`round-${round.id}`} variant="outlined">
                <CardContent sx={{ p: 1.6 }}>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    <Chip size="small" label={`第 ${round.roundIndex} 轮`} />
                    <Chip size="small" variant="outlined" label={`话题 ${round.topicLabel}`} />
                    {round.decision ? <Chip size="small" variant="outlined" label={round.decision} /> : null}
                    {round.trend ? <Chip size="small" variant="outlined" label={`趋势 ${round.trend}`} /> : null}
                  </Stack>
                  {round.summary ? (
                    <Typography color="text.secondary" sx={{ mt: 1, fontSize: 12, lineHeight: 1.6 }}>
                      系统摘要：{round.summary}
                    </Typography>
                  ) : null}
                  <Stack spacing={1.1} sx={{ mt: 1.25 }}>
                    {round.speakers.map((speaker, index) => (
                      <Stack
                        key={`round-${round.id}-${index}`}
                        direction="row"
                        spacing={1.1}
                        justifyContent={speaker.isMine ? 'flex-end' : 'flex-start'}
                      >
                        {!speaker.isMine ? (
                          <AnimalAvatar avatarId={speaker.avatarId || ''} name={speaker.name} size={30} />
                        ) : null}
                        <Card
                          variant="outlined"
                          sx={{
                            maxWidth: '82%',
                            borderColor: speaker.isMine ? 'primary.main' : 'divider',
                            bgcolor: speaker.isMine ? 'primary.main' : 'background.paper',
                            color: speaker.isMine ? '#fff' : 'text.primary',
                          }}
                        >
                          <CardContent sx={{ px: 1.5, py: 1.1, '&:last-child': { pb: 1.1 } }}>
                            <Typography
                              variant="caption"
                              sx={{ color: speaker.isMine ? 'rgba(255,255,255,0.82)' : 'text.secondary' }}
                            >
                              {speaker.name}
                            </Typography>
                            <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                              {speaker.reply}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        ) : fallbackMessages.length > 0 ? (
          <ChatPreviewSection
            title={title}
            items={fallbackMessages}
            emptyLabel={emptyLabel}
            getMine={(item) => Number(item.sender_user_id) === Number(detailUser.id)}
            getName={(item) => item.sender_name}
            getContent={(item) => item.content}
            getAvatarId={(item) =>
              Number(item.sender_user_id) === Number(detailUser.id)
                ? detailUser.avatar_id
                : otherUser.avatarId
            }
          />
        ) : Number(selectedMatch?.roundCount || 0) === 0 ? (
          <Typography color="text.secondary">
            这对虾刚建立，还没进入第一轮互聊。可以点上面的“刷新”或“手动跑一轮”再看。
          </Typography>
        ) : (
          <Typography color="text.secondary">{emptyLabel}</Typography>
        )}
      </CardContent>
    </Card>
  );
};

const Admin = () => {
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [usersData, setUsersData] = useState({ items: [], pagination: { page: 1, totalPages: 1, total: 0 } });
  const [detail, setDetail] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [testingModel, setTestingModel] = useState(false);
  const [modelTestResult, setModelTestResult] = useState(null);
  const [filters, setFilters] = useState({ page: 1, sortOrder: 'desc', gender: '', keyword: '' });
  const [editUser, setEditUser] = useState(emptyEdit);
  const [createUser, setCreateUser] = useState(emptyCreate);
  const [passwordState, setPasswordState] = useState({ id: null, password: '' });
  const [detailTab, setDetailTab] = useState('summary');
  const [selectedDetailMatchId, setSelectedDetailMatchId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [promptDrafts, setPromptDrafts] = useState({});
  const [matchingConfig, setMatchingConfig] = useState({});
  const [systemBusy, setSystemBusy] = useState(false);

  const loadOverview = async () => {
    setLoadingOverview(true);
    try {
      const res = await api.get('/admin/overview');
      setOverview(res.data);
      setSelectedPresetId(res.data.activeAiModelPreset?.id || '');
      setPromptDrafts(res.data.promptTemplates || {});
      setMatchingConfig(res.data.matchingSystem?.config || null);
    } finally {
      setLoadingOverview(false);
    }
  };

  const loadUsers = async (nextFilters = filters) => {
    setLoadingUsers(true);
    try {
      const params = new URLSearchParams();
      params.set('page', nextFilters.page);
      params.set('sortOrder', nextFilters.sortOrder);
      if (nextFilters.gender) params.set('gender', nextFilters.gender);
      if (nextFilters.keyword) params.set('keyword', nextFilters.keyword);
      const res = await api.get(`/admin/users?${params.toString()}`);
      setUsersData(res.data);
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadDetail = async (userId, options = {}) => {
    const preserveView = Boolean(options.preserveView);
    const preferredTab = options.preferredTab ?? detailTab;
    const preferredMatchId = options.preferredMatchId ?? selectedDetailMatchId;
    setDetailLoading(true);
    try {
      const res = await api.get(`/admin/users/${userId}/detail`);
      setDetail(res.data);
      const fallbackMatchId = res.data.matches?.[0]?.matchId ? String(res.data.matches[0].matchId) : null;
      const canKeepMatch = res.data.matches?.some((item) => String(item.matchId) === String(preferredMatchId));
      setDetailTab(preserveView ? preferredTab : 'summary');
      setSelectedDetailMatchId(preserveView && canKeepMatch ? String(preferredMatchId) : fallbackMatchId);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    loadUsers(filters);
  }, [filters]);

  const chartData = useMemo(() => {
    const items = overview?.dailyMessages || [];
    return items.length > 0
      ? items.map((item) => ({ date: item.date.slice(5), count: item.count }))
      : [{ date: 'N/A', count: 0 }];
  }, [overview]);

  const selectedPreset = useMemo(
    () => (overview?.aiModelPresets || []).find((preset) => preset.id === selectedPresetId) || null,
    [overview, selectedPresetId]
  );

  const matchingSystem = overview?.matchingSystem || null;
  const activeSystemMatches = matchingSystem?.snapshot?.activeMatches || [];
  const matchBundles = useMemo(() => {
    const groups = new Map();

    (detail?.matches || []).forEach((match) => {
      groups.set(String(match.matchId), {
        directMessages: [],
        agentConversations: [],
        turns: [],
      });
    });

    (detail?.directMessages || []).forEach((item) => {
      const key = String(item.match_id);
      if (!groups.has(key)) {
        groups.set(key, { directMessages: [], agentConversations: [], turns: [] });
      }
      groups.get(key).directMessages.push(item);
    });

    (detail?.agentConversations || []).forEach((item) => {
      const key = String(item.match_id);
      if (!groups.has(key)) {
        groups.set(key, { directMessages: [], agentConversations: [], turns: [] });
      }
      groups.get(key).agentConversations.push(item);
    });

    (detail?.agentMatchTurns || []).forEach((item) => {
      const key = String(item.match_id);
      if (!groups.has(key)) {
        groups.set(key, { directMessages: [], agentConversations: [], turns: [] });
      }
      groups.get(key).turns.push(item);
    });

    return groups;
  }, [detail]);

  const selectedMatch = useMemo(() => {
    const matches = detail?.matches || [];
    if (!matches.length) return null;
    return matches.find((item) => String(item.matchId) === String(selectedDetailMatchId)) || matches[0];
  }, [detail, selectedDetailMatchId]);

  const selectedMatchBundle = useMemo(() => {
    if (!selectedMatch) {
      return {
        directMessages: [],
        agentConversations: [],
        turns: [],
      };
    }
    return (
      matchBundles.get(String(selectedMatch.matchId)) || {
        directMessages: [],
        agentConversations: [],
        turns: [],
      }
    );
  }, [matchBundles, selectedMatch]);

  const userConversationItems = useMemo(() => {
    const items = [...(detail?.conversations || [])];
    items.sort((a, b) => {
      const createdAtCompare = String(a.created_at || '').localeCompare(String(b.created_at || ''));
      if (createdAtCompare !== 0) return createdAtCompare;
      return Number(a.id || 0) - Number(b.id || 0);
    });
    return items;
  }, [detail]);

  const saveAiModelPreset = async () => {
    if (!selectedPresetId) return;
    await api.put('/admin/settings/ai-model', { presetId: selectedPresetId });
    await loadOverview();
  };

  const testSelectedAiModel = async () => {
    if (!selectedPresetId) return;
    setTestingModel(true);
    try {
      const res = await api.post('/admin/settings/ai-model/test', { presetId: selectedPresetId });
      setModelTestResult(res.data);
    } finally {
      setTestingModel(false);
    }
  };

  const savePromptTemplates = async () => {
    setSystemBusy(true);
    try {
      await api.put('/admin/settings/prompts', { templates: promptDrafts });
      await loadOverview();
    } finally {
      setSystemBusy(false);
    }
  };

  const resetPromptTemplates = async () => {
    if (!window.confirm('确认恢复默认提示词？')) return;
    setSystemBusy(true);
    try {
      await api.post('/admin/settings/prompts/reset');
      await loadOverview();
    } finally {
      setSystemBusy(false);
    }
  };

  const saveMatchingSystem = async () => {
    if (!matchingConfig) return;
    const activeUserId = detail?.user?.id || null;
    const activeTab = detailTab;
    const activeMatchId = selectedDetailMatchId;
    setSystemBusy(true);
    try {
      await api.put('/admin/settings/matching-system', matchingConfig);
      await Promise.all([
        loadOverview(),
        loadUsers(),
        activeUserId
          ? loadDetail(activeUserId, {
              preserveView: true,
              preferredTab: activeTab,
              preferredMatchId: activeMatchId,
            })
          : Promise.resolve(),
      ]);
    } finally {
      setSystemBusy(false);
    }
  };

  const toggleMatchingSystem = async (enabled) => {
    const activeUserId = detail?.user?.id || null;
    const activeTab = detailTab;
    const activeMatchId = selectedDetailMatchId;
    setSystemBusy(true);
    try {
      await api.post('/admin/settings/matching-system/toggle', { enabled });
      await Promise.all([
        loadOverview(),
        loadUsers(),
        activeUserId
          ? loadDetail(activeUserId, {
              preserveView: true,
              preferredTab: activeTab,
              preferredMatchId: activeMatchId,
            })
          : Promise.resolve(),
      ]);
    } finally {
      setSystemBusy(false);
    }
  };

  const runMatchingCycle = async () => {
    const activeUserId = detail?.user?.id || null;
    const activeTab = detailTab;
    const activeMatchId = selectedDetailMatchId;
    setSystemBusy(true);
    try {
      await api.post('/admin/settings/matching-system/run');
      await Promise.all([
        loadOverview(),
        loadUsers(),
        activeUserId
          ? loadDetail(activeUserId, {
              preserveView: true,
              preferredTab: activeTab,
              preferredMatchId: activeMatchId,
            })
          : Promise.resolve(),
      ]);
    } finally {
      setSystemBusy(false);
    }
  };

  const refreshAdminData = async () => {
    const activeUserId = detail?.user?.id || null;
    const activeTab = detailTab;
    const activeMatchId = selectedDetailMatchId;
    setSystemBusy(true);
    try {
      await Promise.all([
        loadOverview(),
        loadUsers(),
        activeUserId
          ? loadDetail(activeUserId, {
              preserveView: true,
              preferredTab: activeTab,
              preferredMatchId: activeMatchId,
            })
          : Promise.resolve(),
      ]);
    } finally {
      setSystemBusy(false);
    }
  };

  const clearMatches = async () => {
    if (!window.confirm('确认清空所有用户之间的虾对与真人匹配记录？')) return;
    setSystemBusy(true);
    try {
      await api.post('/admin/settings/matching-system/clear-matches');
      await loadOverview();
    } finally {
      setSystemBusy(false);
    }
  };

  const openEdit = (user) => {
    setEditUser({
      id: user.id,
      name: user.name,
      shrimp_id: user.shrimp_id || '',
      email: user.email,
      bio: user.bio || '',
      city: user.city || '',
      occupation: user.occupation || '',
      gender: user.gender || '',
      subscription_status: user.subscription_status || 'free',
      social_preference: user.social_preference || 'similar',
      allow_matching: Boolean(user.allow_matching),
      is_admin: Boolean(user.is_admin),
    });
  };

  const saveUser = async () => {
    await api.put(`/admin/users/${editUser.id}`, editUser);
    setEditUser(emptyEdit);
    await Promise.all([loadUsers(), loadOverview()]);
    if (detail?.user?.id === editUser.id) {
      await loadDetail(editUser.id);
    }
  };

  const createNewUser = async () => {
    await api.post('/admin/users', createUser);
    setCreateUser(emptyCreate);
    await Promise.all([loadUsers({ ...filters, page: 1 }), loadOverview()]);
  };

  const changePassword = async () => {
    await api.put(`/admin/users/${passwordState.id}/password`, { password: passwordState.password });
    setPasswordState({ id: null, password: '' });
  };

  const runUserAction = async (userId, action) => {
    setBusyId(userId);
    try {
      await action();
      await Promise.all([loadUsers(), loadOverview()]);
      if (detail?.user?.id === userId) {
        await loadDetail(userId);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loadingOverview && !overview) return <LinearProgress />;
  if (!overview) return <Typography color="error">{t('admin_load_failed')}</Typography>;

  return (
    <Box sx={{ pt: 1 }}>
      <Stack spacing={2.5} sx={{ mb: 3 }}>
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" spacing={2}>
              <Box>
                <Typography variant="h5">{t('admin_title')}</Typography>
                <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 880 }}>
                  这里管理的是全站虾对总开关和推进策略。暂停后会影响所有普通用户，只有先暂停，下面的清空全部匹配才可以执行。
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  color={matchingSystem?.config?.enabled ? 'success' : 'warning'}
                  label={matchingSystem?.config?.enabled ? '虾对运行中' : '虾对已暂停'}
                />
                <Chip
                  variant="outlined"
                  label={`空窗用户 ${matchingSystem?.snapshot?.waitingUsersWithoutActive || 0}`}
                />
                <Chip variant="outlined" label={`待推进 ${matchingSystem?.snapshot?.dueMatches || 0}`} />
              </Stack>
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mt: 2.5 }}>
              <Button
                variant="contained"
                color={matchingSystem?.config?.enabled ? 'warning' : 'primary'}
                disabled={systemBusy}
                onClick={() => toggleMatchingSystem(!matchingSystem?.config?.enabled)}
              >
                {matchingSystem?.config?.enabled ? '暂停全站虾对' : '启动全站虾对'}
              </Button>
              <Button variant="outlined" disabled={systemBusy} startIcon={<RefreshRounded />} onClick={refreshAdminData}>
                刷新
              </Button>
              <Button variant="outlined" disabled={systemBusy} onClick={runMatchingCycle}>
                手动跑一轮
              </Button>
              <Button
                variant="outlined"
                color="error"
                disabled={systemBusy || matchingSystem?.config?.enabled}
                onClick={clearMatches}
              >
                清空全部匹配
              </Button>
              <Button variant="outlined" disabled={systemBusy} onClick={saveMatchingSystem}>
                保存虾跳策略
              </Button>
            </Stack>

            <Box
              sx={{
                mt: 2.5,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              <TextField
                type="number"
                label="系统扫描间隔（秒）"
                inputProps={{ min: 1, max: 30 }}
                value={matchingConfig?.runner_interval_seconds || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, runner_interval_seconds: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="最短虾跳（秒）"
                inputProps={{ min: 1, max: 30 }}
                value={matchingConfig?.min_shrimp_jump_seconds || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, min_shrimp_jump_seconds: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="最长虾跳（秒）"
                value={matchingConfig?.max_shrimp_jump_seconds || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, max_shrimp_jump_seconds: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="单用户最多进行中匹配"
                value={matchingConfig?.max_active_matches_per_user || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, max_active_matches_per_user: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="每轮优先处理用户数"
                value={matchingConfig?.base_users_per_cycle || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, base_users_per_cycle: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="每 10 个用户额外补量"
                value={matchingConfig?.extra_users_per_10_users || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, extra_users_per_10_users: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="每轮最多推进匹配数"
                value={matchingConfig?.max_matches_per_cycle || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, max_matches_per_cycle: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="30s pass 好感阈值"
                value={matchingConfig?.max_jump_reject_threshold || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, max_jump_reject_threshold: Number(event.target.value) }))
                }
              />
              <TextField
                type="number"
                label="发邀请综合阈值"
                value={matchingConfig?.invite_affinity_threshold || ''}
                onChange={(event) =>
                  setMatchingConfig((prev) => ({ ...prev, invite_affinity_threshold: Number(event.target.value) }))
                }
              />
            </Box>

            <TextField
              sx={{ mt: 1.5 }}
              fullWidth
              multiline
              minRows={3}
              label="策略说明"
              value={matchingConfig?.strategy_note || ''}
              onChange={(event) =>
                setMatchingConfig((prev) => ({ ...prev, strategy_note: event.target.value }))
              }
            />

            <Stack spacing={0.75} sx={{ mt: 2 }}>
              {(matchingSystem?.strategyPreview?.phases || []).map((line) => (
                <Typography key={line} color="text.secondary" sx={{ fontSize: 13 }}>
                  {line}
                </Typography>
              ))}
            </Stack>

            <Divider sx={{ my: 2.5 }} />

            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              当前推进中的虾对
            </Typography>
            <Box
              sx={{
                mt: 1.5,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', xl: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {activeSystemMatches.length > 0 ? (
                activeSystemMatches.map((match) => (
                  <Card key={`system-match-${match.id}`} variant="outlined">
                    <CardContent sx={{ p: 1.75 }}>
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography variant="subtitle2">
                          {match.user1Name} × {match.user2Name} · {match.status}
                        </Typography>
                        <Chip size="small" variant="outlined" label={`虾跳 ${match.shrimpJumpSeconds || 0}s`} />
                      </Stack>
                      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                        <Chip size="small" label={`好感 ${match.affinityScore || 0}`} />
                        <Chip size="small" label={`继续值 ${match.continueScore || 0}`} />
                        <Chip size="small" label={`热度 ${match.heat || 0}`} />
                        <Chip size="small" label={`第 ${match.roundCount || 0} 轮`} />
                      </Stack>
                      <Typography color="text.secondary" sx={{ mt: 1, fontSize: 12, lineHeight: 1.6 }}>
                        {match.heartbeatReason || '等待下一次虾跳'}
                      </Typography>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Typography color="text.secondary">当前没有正在推进中的虾对。</Typography>
              )}
            </Box>

            <Divider sx={{ my: 2.5 }} />

            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              模型与提示词
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              提示词现在可以直接在这里按文本修改，不再展示成代码块。
            </Typography>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mt: 2.5 }}>
              <TextField
                select
                fullWidth
                label={t('admin_model_active')}
                value={selectedPresetId}
                onChange={(event) => {
                  setSelectedPresetId(event.target.value);
                  setModelTestResult(null);
                }}
              >
                {(overview.aiModelPresets || []).map((preset) => (
                  <MenuItem key={preset.id} value={preset.id}>
                    {preset.label} · {preset.modelLabel || preset.model}
                  </MenuItem>
                ))}
              </TextField>
              <Button variant="contained" onClick={saveAiModelPreset}>
                {t('admin_model_save')}
              </Button>
              <Button variant="outlined" startIcon={<Api />} disabled={testingModel || !selectedPresetId} onClick={testSelectedAiModel}>
                {testingModel ? '测试中…' : '测试模型'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<PersonAddAlt1 />}
                onClick={() => {
                  setCreateUser(emptyCreate);
                  setCreateOpen(true);
                }}
              >
                {t('admin_create_user')}
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              {t('admin_model_current')}: {overview.activeAiModelPreset?.label} · {overview.activeAiModelPreset?.modelLabel || overview.activeAiModelPreset?.model}
            </Typography>
            {selectedPreset ? (
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
                <Chip size="small" variant="outlined" label={`端点 ${selectedPreset.endpoint}`} />
                <Chip size="small" variant="outlined" label={selectedPreset.baseUrl || '未配置 base URL'} />
                <Chip
                  size="small"
                  color={selectedPreset.configured ? 'success' : 'warning'}
                  label={selectedPreset.configured ? '配置完整' : '配置不完整'}
                />
              </Stack>
            ) : null}
            {modelTestResult ? (
              <Card variant="outlined" sx={{ mt: 1.5, borderColor: modelTestResult.available ? 'success.main' : 'warning.main' }}>
                <CardContent sx={{ p: 2 }}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} flexWrap="wrap" useFlexGap>
                    <Chip
                      size="small"
                      color={modelTestResult.available ? 'success' : 'warning'}
                      label={modelTestResult.available ? '模型可用' : '模型不可用'}
                    />
                    <Chip size="small" variant="outlined" label={`延时 ${modelTestResult.latencyMs}ms`} />
                    <Chip size="small" variant="outlined" label={modelTestResult.model || '未解析到模型名'} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.2 }}>
                    测试地址：{modelTestResult.baseUrl || '—'}
                  </Typography>
                  <Typography variant="body2" color={modelTestResult.available ? 'text.secondary' : 'warning.main'} sx={{ mt: 0.8, whiteSpace: 'pre-wrap' }}>
                    {modelTestResult.available
                      ? `返回摘要：${modelTestResult.contentPreview || '（无）'}`
                      : `失败原因：${modelTestResult.error || '未知错误'}`}
                  </Typography>
                </CardContent>
              </Card>
            ) : null}

            <Box
              sx={{
                mt: 2.5,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', xl: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {Object.entries(promptDrafts || {}).map(([key, value]) => (
                <TextField
                  key={key}
                  label={key}
                  multiline
                  minRows={6}
                  value={value}
                  onChange={(event) =>
                    setPromptDrafts((prev) => ({ ...prev, [key]: event.target.value }))
                  }
                />
              ))}
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button variant="contained" disabled={systemBusy} onClick={savePromptTemplates}>
                保存提示词
              </Button>
              <Button variant="outlined" disabled={systemBusy} onClick={resetPromptTemplates}>
                恢复默认提示词
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <StatCard title={t('admin_users')} value={overview.totalUsers} icon={<People />} color="#1e40af" />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard title={t('admin_messages')} value={overview.totalConversations} icon={<Chat />} color="#059669" />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard title={t('admin_matches')} value={`${overview.totalMatches}/${overview.connectedMatches}`} icon={<Whatshot />} color="#dc2626" />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard title={t('admin_api_calls')} value={overview.aiTokens?.toLocaleString?.() || overview.aiTokens} icon={<Api />} color="#7c3aed" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} xl={7}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                {t('admin_chart_title')}
              </Typography>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1e40af" radius={[4, 4, 0, 0]} name={t('admin_messages')} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} xl={5}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('admin_audit_overview')}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {t('admin_api_calls_hint')}
              </Typography>
              <Stack spacing={1.2} sx={{ mt: 2 }}>
                <Chip label={`Prompt Tokens · ${overview.aiPromptTokens?.toLocaleString?.() || 0}`} />
                <Chip label={`Completion Tokens · ${overview.aiCompletionTokens?.toLocaleString?.() || 0}`} />
                <Chip label={`AI Calls · ${overview.aiCalls}`} />
                <Chip label={`Strategy Turns · ${overview.totalMatchTurns || 0}`} />
                <Chip label={`Audit Logs · ${overview.totalAuditLogs}`} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', lg: 'row' }}
            justifyContent="space-between"
            spacing={1.5}
            sx={{ mb: 2 }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t('admin_user_list')}
            </Typography>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25}>
              <TextField
                label={t('admin_filter_keyword')}
                size="small"
                value={filters.keyword}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, keyword: event.target.value, page: 1 }))
                }
              />
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>{t('admin_filter_gender')}</InputLabel>
                <Select
                  label={t('admin_filter_gender')}
                  value={filters.gender}
                  onChange={(event) =>
                    setFilters((prev) => ({ ...prev, gender: event.target.value, page: 1 }))
                  }
                >
                  <MenuItem value="">{t('admin_filter_all')}</MenuItem>
                  <MenuItem value="male">{t('auth_gender_male')}</MenuItem>
                  <MenuItem value="female">{t('auth_gender_female')}</MenuItem>
                  <MenuItem value="other">{t('auth_gender_other')}</MenuItem>
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>{t('admin_sort_order')}</InputLabel>
                <Select
                  label={t('admin_sort_order')}
                  value={filters.sortOrder}
                  onChange={(event) =>
                    setFilters((prev) => ({ ...prev, sortOrder: event.target.value, page: 1 }))
                  }
                >
                  <MenuItem value="desc">{t('admin_sort_desc')}</MenuItem>
                  <MenuItem value="asc">{t('admin_sort_asc')}</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Stack>

          {loadingUsers && <LinearProgress sx={{ mb: 2 }} />}

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('admin_col_id')}</TableCell>
                  <TableCell>{t('admin_col_public_id')}</TableCell>
                  <TableCell>{t('admin_col_name')}</TableCell>
                  <TableCell>{t('admin_col_account')}</TableCell>
                  <TableCell>{t('admin_col_gender')}</TableCell>
                  <TableCell align="center">{t('admin_col_messages')}</TableCell>
                  <TableCell align="center">{t('admin_col_progress')}</TableCell>
                  <TableCell align="center">{t('admin_col_plan')}</TableCell>
                  <TableCell>{t('admin_col_date')}</TableCell>
                  <TableCell>{t('admin_actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {usersData.items.map((user) => (
                  <TableRow hover key={user.id}>
                    <TableCell>{user.id}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                        {user.public_id || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AnimalAvatar avatarId={user.avatar_id} name={user.name} size={28} />
                        <Box>
                          <Typography variant="body2">{user.name}</Typography>
                          <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }}>
                            {user.is_admin ? <Chip size="small" label="admin" color="secondary" /> : null}
                            {user.shrimp_id ? <Chip size="small" label={`@${user.shrimp_id}`} color="primary" variant="outlined" /> : null}
                            {user.city ? <Chip size="small" label={user.city} variant="outlined" /> : null}
                          </Stack>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      {user.gender === 'male'
                        ? t('auth_gender_male')
                        : user.gender === 'female'
                          ? t('auth_gender_female')
                          : user.gender === 'other'
                            ? t('auth_gender_other')
                            : '—'}
                    </TableCell>
                    <TableCell align="center">{user.message_count}</TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} alignItems="center">
                        <LinearProgress
                          variant="determinate"
                          value={user.learning_progress || 0}
                          sx={{ flex: 1, height: 6, borderRadius: 3 }}
                        />
                        <Typography variant="caption">{user.learning_progress || 0}%</Typography>
                      </Stack>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`readiness ${getReadinessScore(user.matching_readiness)}%`}
                        sx={{ mt: 0.75 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={user.subscription_status === 'premium' ? t('nav_premium') : t('nav_free')}
                        size="small"
                        color={user.subscription_status === 'premium' ? 'primary' : 'default'}
                      />
                    </TableCell>
                    <TableCell>{user.created_at?.slice(0, 16)}</TableCell>
                    <TableCell>
                      <Stack direction="row" flexWrap="wrap" gap={1}>
                        <Button size="small" variant="outlined" onClick={() => loadDetail(user.id)}>
                          {t('admin_view_detail')}
                        </Button>
                        <Button size="small" variant="outlined" onClick={() => openEdit(user)}>
                          {t('admin_edit')}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setPasswordState({ id: user.id, password: '' })}
                        >
                          {t('admin_password')}
                        </Button>
                        <Button
                          size="small"
                          color="warning"
                          variant="outlined"
                          disabled={busyId === user.id}
                          onClick={() => {
                            if (window.confirm(t('admin_confirm_clear'))) {
                              runUserAction(user.id, () => api.post(`/admin/users/${user.id}/clear-history`));
                            }
                          }}
                        >
                          {t('admin_clear_history')}
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          disabled={busyId === user.id}
                          onClick={() => {
                            if (window.confirm(t('admin_confirm_delete'))) {
                              runUserAction(user.id, () => api.delete(`/admin/users/${user.id}`));
                            }
                          }}
                        >
                          {t('admin_delete')}
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {t('admin_pagination_total')}: {usersData.pagination.total}
            </Typography>
            <Pagination
              page={usersData.pagination.page}
              count={usersData.pagination.totalPages}
              color="primary"
              onChange={(_, value) => setFilters((prev) => ({ ...prev, page: value }))}
            />
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={Boolean(editUser.id)} onClose={() => setEditUser(emptyEdit)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('admin_edit')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label={t('admin_col_name')} value={editUser.name} onChange={(event) => setEditUser((prev) => ({ ...prev, name: event.target.value }))} />
            <TextField label={t('set_shrimp_id')} value={editUser.shrimp_id} onChange={(event) => setEditUser((prev) => ({ ...prev, shrimp_id: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) }))} />
            <TextField label={t('admin_col_account')} value={editUser.email} onChange={(event) => setEditUser((prev) => ({ ...prev, email: event.target.value }))} />
            <TextField label={t('set_bio')} value={editUser.bio} multiline minRows={3} onChange={(event) => setEditUser((prev) => ({ ...prev, bio: event.target.value }))} />
            <TextField label={t('set_city')} value={editUser.city} onChange={(event) => setEditUser((prev) => ({ ...prev, city: event.target.value }))} />
            <TextField label={t('set_occupation')} value={editUser.occupation} onChange={(event) => setEditUser((prev) => ({ ...prev, occupation: event.target.value }))} />
            <TextField select label={t('set_gender')} value={editUser.gender} onChange={(event) => setEditUser((prev) => ({ ...prev, gender: event.target.value }))}>
              <MenuItem value="">{t('admin_filter_all')}</MenuItem>
              <MenuItem value="male">{t('auth_gender_male')}</MenuItem>
              <MenuItem value="female">{t('auth_gender_female')}</MenuItem>
              <MenuItem value="other">{t('auth_gender_other')}</MenuItem>
            </TextField>
            <TextField select label={t('admin_col_plan')} value={editUser.subscription_status} onChange={(event) => setEditUser((prev) => ({ ...prev, subscription_status: event.target.value }))}>
              <MenuItem value="free">{t('nav_free')}</MenuItem>
              <MenuItem value="premium">{t('nav_premium')}</MenuItem>
            </TextField>
            <TextField select label={t('set_social_mode')} value={editUser.social_preference} onChange={(event) => setEditUser((prev) => ({ ...prev, social_preference: event.target.value }))}>
              <MenuItem value="similar">{t('set_similar')}</MenuItem>
              <MenuItem value="different">{t('set_different')}</MenuItem>
            </TextField>
            <TextField select label={t('admin_allow_matching')} value={editUser.allow_matching ? '1' : '0'} onChange={(event) => setEditUser((prev) => ({ ...prev, allow_matching: event.target.value === '1' }))}>
              <MenuItem value="1">{t('admin_yes')}</MenuItem>
              <MenuItem value="0">{t('admin_no')}</MenuItem>
            </TextField>
            <TextField select label="Admin" value={editUser.is_admin ? '1' : '0'} onChange={(event) => setEditUser((prev) => ({ ...prev, is_admin: event.target.value === '1' }))}>
              <MenuItem value="0">false</MenuItem>
              <MenuItem value="1">true</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditUser(emptyEdit)}>{t('admin_cancel')}</Button>
          <Button variant="contained" onClick={saveUser}>{t('admin_save')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('admin_create_user')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label={t('admin_col_name')} value={createUser.name} onChange={(event) => setCreateUser((prev) => ({ ...prev, name: event.target.value }))} />
            <TextField label={t('set_shrimp_id')} value={createUser.shrimp_id} onChange={(event) => setCreateUser((prev) => ({ ...prev, shrimp_id: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) }))} />
            <TextField label={t('admin_col_account')} value={createUser.email} onChange={(event) => setCreateUser((prev) => ({ ...prev, email: event.target.value }))} />
            <TextField label={t('admin_new_password')} type="password" value={createUser.password} onChange={(event) => setCreateUser((prev) => ({ ...prev, password: event.target.value }))} />
            <TextField label={t('set_bio')} value={createUser.bio} multiline minRows={3} onChange={(event) => setCreateUser((prev) => ({ ...prev, bio: event.target.value }))} />
            <TextField label={t('set_city')} value={createUser.city} onChange={(event) => setCreateUser((prev) => ({ ...prev, city: event.target.value }))} />
            <TextField label={t('set_occupation')} value={createUser.occupation} onChange={(event) => setCreateUser((prev) => ({ ...prev, occupation: event.target.value }))} />
            <TextField select label={t('set_gender')} value={createUser.gender} onChange={(event) => setCreateUser((prev) => ({ ...prev, gender: event.target.value }))}>
              <MenuItem value="">{t('admin_filter_all')}</MenuItem>
              <MenuItem value="male">{t('auth_gender_male')}</MenuItem>
              <MenuItem value="female">{t('auth_gender_female')}</MenuItem>
              <MenuItem value="other">{t('auth_gender_other')}</MenuItem>
            </TextField>
            <TextField select label="Admin" value={createUser.is_admin ? '1' : '0'} onChange={(event) => setCreateUser((prev) => ({ ...prev, is_admin: event.target.value === '1' }))}>
              <MenuItem value="0">false</MenuItem>
              <MenuItem value="1">true</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>{t('admin_cancel')}</Button>
          <Button
            variant="contained"
            onClick={async () => {
              await createNewUser();
              setCreateOpen(false);
            }}
          >
            {t('admin_create_user')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(passwordState.id)} onClose={() => setPasswordState({ id: null, password: '' })} maxWidth="xs" fullWidth>
        <DialogTitle>{t('admin_password')}</DialogTitle>
        <DialogContent>
          <TextField
            sx={{ mt: 1 }}
            fullWidth
            label={t('admin_new_password')}
            type="password"
            value={passwordState.password}
            onChange={(event) => setPasswordState((prev) => ({ ...prev, password: event.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordState({ id: null, password: '' })}>{t('admin_cancel')}</Button>
          <Button variant="contained" onClick={changePassword}>{t('admin_save')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(detail)}
        onClose={() => {
          setDetail(null);
          setSelectedDetailMatchId(null);
        }}
        maxWidth="xl"
        fullWidth
      >
        <DialogTitle>{t('admin_detail_title')}</DialogTitle>
        <DialogContent dividers sx={{ minHeight: 620 }}>
          {detailLoading || !detail ? (
            <LinearProgress />
          ) : (
            <>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
                <Card sx={{ flex: 1 }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <AnimalAvatar avatarId={detail.user.avatar_id} name={detail.user.name} size={52} />
                      <Box>
                        <Typography variant="h6">{detail.user.name}</Typography>
                        <Typography color="text.secondary">{detail.user.email}</Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
                      {detail.user.shrimp_id ? <Chip label={`@${detail.user.shrimp_id}`} color="primary" variant="outlined" /> : null}
                      {detail.user.city ? <Chip label={detail.user.city} /> : null}
                      {detail.user.gender ? <Chip label={formatUserGender(detail.user.gender, t)} /> : null}
                      {detail.user.occupation ? <Chip label={detail.user.occupation} /> : null}
                      <Chip label={`ID · ${detail.user.public_id}`} variant="outlined" />
                      <Chip label={`Readiness · ${getReadinessScore(detail.agent?.matching_readiness)}%`} color="primary" variant="outlined" />
                    </Stack>
                    <Typography sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>{detail.user.bio || t('common_empty')}</Typography>
                  </CardContent>
                </Card>
                <Card sx={{ width: { xs: '100%', md: 380 } }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {t('admin_summary_title')}
                    </Typography>
                    <Stack spacing={1} sx={{ mt: 1.5 }}>
                      <Chip label={`Messages · ${detail.summary.message_count}`} />
                      <Chip label={`Matches · ${detail.summary.total_matches}`} />
                      <Chip label={`Connected · ${detail.summary.connected_matches}`} />
                      <Chip label={`AI Calls · ${detail.summary.ai_call_count}`} />
                      <Chip label={`Audit Logs · ${detail.summary.audit_count}`} />
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>

              <Tabs value={detailTab} onChange={(_, value) => setDetailTab(value)} sx={{ mb: 2 }}>
                <Tab value="summary" label={t('admin_detail_summary')} />
                <Tab value="audit" label={t('admin_detail_audit')} />
                <Tab value="prompts" label={t('admin_detail_prompts')} />
                <Tab value="conversations" label={t('admin_detail_conversations')} />
              </Tabs>

              {detailTab === 'summary' && (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <JsonCard title={t('admin_agent_state')} data={detail.agent || {}} />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                          {t('admin_match_snapshot')}
                        </Typography>
                        <Stack spacing={1.1}>
                          {detail.matches?.length > 0 ? (
                            detail.matches.map((match) => {
                              const status = getAdminMatchStatus(match, t);
                              const bundle = matchBundles.get(String(match.matchId)) || {
                                directMessages: [],
                                agentConversations: [],
                                turns: [],
                              };
                              const active = String(selectedMatch?.matchId) === String(match.matchId);

                              return (
                                <Card
                                  key={`summary-match-${match.matchId}`}
                                  variant="outlined"
                                  onClick={() => {
                                    setSelectedDetailMatchId(String(match.matchId));
                                    setDetailTab('conversations');
                                  }}
                                  sx={{
                                    cursor: 'pointer',
                                    borderColor: active ? 'primary.main' : 'divider',
                                    bgcolor: active ? 'rgba(30, 64, 175, 0.04)' : 'background.paper',
                                  }}
                                >
                                  <CardContent sx={{ py: 1.35 }}>
                                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                                      <Typography variant="subtitle2">
                                        {detail.user.name} × {match.otherUser?.name}
                                      </Typography>
                                      <Chip size="small" color={status.color} label={status.label} />
                                    </Stack>
                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                                      <Chip size="small" variant="outlined" label={`匹配 ${match.matchRate || 0}%`} />
                                      <Chip size="small" variant="outlined" label={`热度 ${match.heat || 0}`} />
                                      <Chip size="small" variant="outlined" label={`AI 互聊 ${bundle.agentConversations.length}`} />
                                      <Chip size="small" variant="outlined" label={`真人消息 ${bundle.directMessages.length}`} />
                                    </Stack>
                                    <Typography color="text.secondary" sx={{ mt: 1, fontSize: 13, lineHeight: 1.7 }}>
                                      {match.reason || '暂无额外说明'}
                                    </Typography>
                                  </CardContent>
                                </Card>
                              );
                            })
                          ) : (
                            <Typography color="text.secondary">{t('common_empty')}</Typography>
                          )}
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <JsonCard title={t('admin_persona_card')} data={detail.agent?.persona_card || {}} />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <JsonCard title={t('admin_match_readiness')} data={detail.agent?.matching_readiness || {}} />
                  </Grid>
                </Grid>
              )}

              {detailTab === 'audit' && (
                <Stack spacing={2}>
                  <TimelineSection
                    title={t('admin_usage_logs')}
                    items={detail.aiUsageLogs}
                    formatter={(item) =>
                      `${item.feature} · ${item.model}\nPrompt ${item.prompt_tokens} / Completion ${item.completion_tokens} / Total ${item.total_tokens}`
                    }
                    emptyLabel={t('common_empty')}
                  />
                  <Stack spacing={2}>
                    {detail.aiAuditLogs.length > 0 ? (
                      detail.aiAuditLogs.map((item) => (
                        <Card key={item.id} variant="outlined">
                          <CardContent sx={{ p: 2 }}>
                            <Typography variant="subtitle2">
                              {item.feature} · {item.model} · {item.endpoint}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item.created_at}
                            </Typography>
                            <Grid container spacing={2} sx={{ mt: 0.5 }}>
                              <Grid item xs={12} md={6}>
                                <JsonCard title={t('admin_request_payload')} data={item.request_payload} />
                              </Grid>
                              <Grid item xs={12} md={6}>
                                <JsonCard title={t('admin_response_payload')} data={item.response_payload} />
                              </Grid>
                            </Grid>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <Typography color="text.secondary">{t('common_empty')}</Typography>
                    )}
                  </Stack>
                </Stack>
              )}

              {detailTab === 'prompts' && (
                <Stack spacing={2}>
                  <Typography color="text.secondary">{t('admin_prompt_desc')}</Typography>
                  {Object.entries(detail.promptTemplates || {}).map(([key, value]) => (
                    <Card key={key} variant="outlined">
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary">
                          {key}
                        </Typography>
                        <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                          {value}
                        </Typography>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              )}

              {detailTab === 'conversations' && (
                <Grid container spacing={2}>
                  <Grid item xs={12} lg={4}>
                    <Card variant="outlined">
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                          虾对列表
                        </Typography>
                        <Stack spacing={1.1}>
                          {detail.matches?.length > 0 ? (
                            detail.matches.map((match) => {
                              const status = getAdminMatchStatus(match, t);
                              const bundle = matchBundles.get(String(match.matchId)) || {
                                directMessages: [],
                                agentConversations: [],
                                turns: [],
                              };
                              const active = String(selectedMatch?.matchId) === String(match.matchId);

                              return (
                                <Card
                                  key={`detail-match-${match.matchId}`}
                                  variant="outlined"
                                  onClick={() => setSelectedDetailMatchId(String(match.matchId))}
                                  sx={{
                                    cursor: 'pointer',
                                    borderColor: active ? 'primary.main' : 'divider',
                                    bgcolor: active ? 'rgba(30, 64, 175, 0.04)' : 'background.paper',
                                  }}
                                >
                                  <CardContent sx={{ py: 1.35 }}>
                                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                                      <Stack direction="row" spacing={1.1} alignItems="center" sx={{ minWidth: 0 }}>
                                        <AnimalAvatar
                                          avatarId={match.otherUser?.avatarId}
                                          name={match.otherUser?.name}
                                          size={34}
                                        />
                                        <Box sx={{ minWidth: 0 }}>
                                          <Typography variant="subtitle2" noWrap>
                                            {match.otherUser?.name}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary">
                                            {match.createdAt?.slice(0, 16) || '—'}
                                          </Typography>
                                        </Box>
                                      </Stack>
                                      <Chip size="small" color={status.color} label={status.label} />
                                    </Stack>
                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                                      <Chip size="small" variant="outlined" label={`匹配 ${match.matchRate || 0}%`} />
                                      <Chip size="small" variant="outlined" label={`热度 ${match.heat || 0}`} />
                                      <Chip size="small" variant="outlined" label={`AI ${bundle.agentConversations.length}`} />
                                      <Chip size="small" variant="outlined" label={`聊 ${bundle.directMessages.length}`} />
                                    </Stack>
                                  </CardContent>
                                </Card>
                              );
                            })
                          ) : (
                            <Typography color="text.secondary">{t('common_empty')}</Typography>
                          )}
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} lg={8}>
                    <Stack spacing={2}>
                      {selectedMatch ? (
                        <>
                          <Card variant="outlined">
                            <CardContent sx={{ p: 2 }}>
                              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1.5}>
                                <Box>
                                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                    {detail.user.name} × {selectedMatch.otherUser?.name}
                                  </Typography>
                                  <Typography color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.7 }}>
                                    {selectedMatch.reason || '暂无额外说明'}
                                  </Typography>
                                </Box>
                                <Chip size="small" {...getAdminMatchStatus(selectedMatch, t)} />
                              </Stack>
                              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
                                <Chip size="small" variant="outlined" label={`匹配 ${selectedMatch.matchRate || 0}%`} />
                                <Chip size="small" variant="outlined" label={`热度 ${selectedMatch.heat || 0}`} />
                                <Chip size="small" variant="outlined" label={`继续值 ${selectedMatch.continueScore || 0}`} />
                                <Chip size="small" variant="outlined" label={`轮次 ${selectedMatch.roundCount || 0}`} />
                                <Chip size="small" variant="outlined" label={`AI 互聊 ${selectedMatchBundle.agentConversations.length}`} />
                                <Chip size="small" variant="outlined" label={`真人消息 ${selectedMatchBundle.directMessages.length}`} />
                              </Stack>
                            </CardContent>
                          </Card>

                          <AgentRoundSection
                            title={t('admin_agent_chat')}
                            turns={selectedMatchBundle.turns || []}
                            fallbackMessages={selectedMatchBundle.agentConversations || []}
                            detailUser={detail.user}
                            selectedMatch={selectedMatch}
                            emptyLabel={t('common_empty')}
                          />

                          <TimelineSection
                            title={t('admin_agent_strategy')}
                            items={selectedMatchBundle.turns || []}
                            formatter={formatStrategyTurn}
                            emptyLabel={t('common_empty')}
                          />

                          <ChatPreviewSection
                            title={t('admin_direct_chat')}
                            items={selectedMatchBundle.directMessages}
                            emptyLabel={t('common_empty')}
                            getMine={(item) => Number(item.sender_user_id) === Number(detail.user.id)}
                            getName={(item) => item.sender_name}
                            getContent={(item) => item.content}
                            getAvatarId={(item) =>
                              Number(item.sender_user_id) === Number(detail.user.id)
                                ? detail.user.avatar_id
                                : selectedMatch.otherUser?.avatarId
                            }
                          />
                        </>
                      ) : (
                        <Card variant="outlined">
                          <CardContent sx={{ p: 2 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                              当前没有活跃虾对
                            </Typography>
                            <Typography color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.7 }}>
                              这个用户暂时还没有可查看的虾对，但下面仍然可以看到他和社交虾的对话。
                            </Typography>
                          </CardContent>
                        </Card>
                      )}

                      <ChatPreviewSection
                        title={t('admin_user_ai_chat')}
                        items={userConversationItems}
                        emptyLabel={t('common_empty')}
                        getMine={(item) => item.role === 'user'}
                        getName={(item) => (item.role === 'user' ? detail.user.name : '社交虾')}
                        getContent={(item) => item.content}
                        getAvatarId={(item) => (item.role === 'user' ? detail.user.avatar_id : '')}
                      />
                    </Stack>
                  </Grid>
                </Grid>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setDetail(null);
              setSelectedDetailMatchId(null);
            }}
          >
            {t('admin_cancel')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Admin;
