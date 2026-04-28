import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import {
  AutoAwesome,
  CloseRounded,
  RefreshRounded,
  TravelExploreRounded,
} from '@mui/icons-material';
import {
  acceptInvite,
  getMatchConversations,
  rejectMatch,
  triggerMatching,
} from '../../store/matchSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import AnimalAvatar from '../../components/Avatar/AnimalAvatar';
import { formatMessageTimestamp, shouldShowTimestamp } from '../../utils/messageTime';
import { guestDemoMatches } from '../../data/guestDemo';

const statusLabelMap = {
  chatting: 'match_status_chatting',
  pending: 'match_status_chatting',
  invited: 'match_status_invited',
};

const buildTagList = (match, tagPrefs = {}, t) => {
  const tags = [];
  const other = match.otherUser || {};
  if (tagPrefs.city !== false && other.city) tags.push({ key: 'city', label: other.city });
  if (tagPrefs.gender !== false && other.gender) {
    const label =
      other.gender === 'male'
        ? t('set_tag_gender_male')
        : other.gender === 'female'
          ? t('set_tag_gender_female')
          : t('set_tag_gender_other');
    tags.push({ key: 'gender', label });
  }
  if (tagPrefs.occupation !== false && other.occupation) {
    tags.push({ key: 'occupation', label: other.occupation });
  }
  if (other.mbti) tags.push({ key: 'mbti', label: other.mbti });
  if (tagPrefs.interest !== false) {
    (other.profile?.interests || []).forEach((item) => {
      tags.push({ key: `i-${item}`, label: item });
    });
  }
  return tags.slice(0, 9);
};

const MatchCard = ({ match, onAccept, onReject, onReveal, tagPrefs, t }) => {
  const tags = buildTagList(match, tagPrefs, t);
  const isInvited = match.status === 'invited';

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" spacing={2}>
          <Stack direction="row" spacing={1.4} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
            <AnimalAvatar avatarId={match.otherUser?.avatarId} name={match.otherUser?.name} size={44} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" noWrap>
                {match.otherUser?.name}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: 13 }} noWrap>
                {match.otherUser?.summary || match.otherUser?.profile?.bio || ''}
              </Typography>
            </Box>
          </Stack>
          <Chip label={`${match.matchRate}%`} color="primary" />
        </Stack>

        <Typography color="text.secondary" sx={{ mt: 2, fontSize: 14, lineHeight: 1.7 }}>
          {match.reason || t('match_reason')}
        </Typography>

        <Box sx={{ mt: 2 }}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {t('match_heat')}
            </Typography>
            <Typography variant="body2">{match.heat}%</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={match.heat} sx={{ height: 8, borderRadius: 999 }} />
        </Box>

        {tags.length > 0 && (
          <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 2 }}>
            {tags.map((tag) => (
              <Chip key={tag.key} label={tag.label} size="small" variant="outlined" />
            ))}
          </Stack>
        )}

        <Stack direction="row" spacing={1} sx={{ mt: 2.2 }}>
          <Chip
            label={t(statusLabelMap[match.status] || 'match_status_chatting')}
            size="small"
            color={isInvited ? 'secondary' : 'default'}
          />
          {isInvited && !match.myAccepted && (
            <Chip size="small" label={t('match_waiting_you')} color="primary" />
          )}
          {isInvited && match.myAccepted && !match.theirAccepted && (
            <Chip size="small" label={t('match_waiting_them')} color="warning" />
          )}
        </Stack>

        <Stack direction="row" spacing={1.2} sx={{ mt: 2.4 }} flexWrap="wrap" useFlexGap>
          {match.agentTranscriptCount > 0 && (
            <Button size="small" variant="text" startIcon={<AutoAwesome />} onClick={onReveal}>
              {t('match_view_agent_chat')}
            </Button>
          )}
          {isInvited && !match.myAccepted && (
            <>
              <Button size="small" variant="contained" onClick={onAccept}>
                {t('common_accept')}
              </Button>
              <Button size="small" variant="outlined" onClick={onReject}>
                {t('common_reject')}
              </Button>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

const Matches = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { matches, matchingStatus, pausedReason, learningProgress, isTriggering, conversations, system } = useSelector(
    (state) => state.match
  );
  const user = useSelector((state) => state.auth.user);
  const [transcriptMatch, setTranscriptMatch] = useState(null);
  const isGuest = Boolean(user?.isGuest);
  const [guestNotice, setGuestNotice] = useState('');

  useEffect(() => {
    if (isGuest) return;
    dispatch(triggerMatching());
  }, [dispatch, isGuest]);

  if (isGuest) {
    return (
      <Box>
        <Card sx={{ mb: 2.5, border: '1px solid rgba(96, 165, 250, 0.28)' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="h6">{t('match_guest_title')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
              {t('match_guest_desc')}
            </Typography>
          </CardContent>
        </Card>

        <Grid container spacing={2.5}>
          {guestDemoMatches.map((match) => (
            <Grid item xs={12} md={6} key={match.matchId}>
              <MatchCard
                match={match}
                onAccept={() => setGuestNotice(t('guest_action_blocked'))}
                onReject={() => setGuestNotice(t('guest_action_blocked'))}
                onReveal={() => setGuestNotice(t('guest_action_blocked'))}
                tagPrefs={{ city: true, gender: true, occupation: true, interest: true }}
                t={t}
              />
            </Grid>
          ))}
        </Grid>
        {guestNotice ? (
          <Card sx={{ mt: 2.5 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography color="text.secondary">{guestNotice}</Typography>
            </CardContent>
          </Card>
        ) : null}
      </Box>
    );
  }

  // 虾对 ONLY shows non-connected (in-progress + invited). Connected ones live in 虾聊.
  const groups = useMemo(
    () => ({
      invited: matches.filter((item) => item.status === 'invited' && !item.myAccepted && !item.theirAccepted),
      active: matches.filter((item) => item.status === 'chatting' || item.status === 'pending'),
    }),
    [matches]
  );

  const handleAccept = async (matchId) => {
    await dispatch(acceptInvite(matchId));
    dispatch(triggerMatching());
  };

  const handleReject = async (matchId) => {
    await dispatch(rejectMatch(matchId));
    dispatch(triggerMatching());
  };

  const handleReveal = async (match) => {
    setTranscriptMatch(match);
    await dispatch(getMatchConversations(match.matchId));
  };

  if (matchingStatus === 'learning') {
    return (
      <Card>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <TravelExploreRounded sx={{ fontSize: 56, color: 'primary.main' }} />
          <Typography variant="h5" sx={{ mt: 2 }}>
            {t('match_learning_title')}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 560, mx: 'auto' }}>
            {t('match_learning_desc')}
          </Typography>
          <Typography variant="h3" sx={{ mt: 3 }}>
            {learningProgress}%
          </Typography>
          <LinearProgress
            variant="determinate"
            value={learningProgress}
            sx={{ mt: 2, maxWidth: 420, mx: 'auto', height: 10, borderRadius: 999 }}
          />
        </CardContent>
      </Card>
    );
  }

  if (matchingStatus === 'paused' && pausedReason === 'admin_account') {
    return (
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h6">管理员账号不参与虾对</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 640, lineHeight: 1.8 }}>
            管理员账号不会进入普通用户的虾对流程。要查看虾跳总开关、暂停状态和所有用户的推进情况，请直接去管理后台。
          </Typography>
          <Button variant="contained" sx={{ mt: 2.5 }} onClick={() => navigate('/admin')}>
            打开管理后台
          </Button>
        </CardContent>
      </Card>
    );
  }

  const sections = [
    { key: 'invited', title: t('match_section_invited'), items: groups.invited },
    { key: 'active', title: t('match_section_active'), items: groups.active },
  ];

  return (
    <Box>
      {matchingStatus === 'paused' && (
        <Card sx={{ mb: 2.5, border: '1px solid rgba(255, 183, 77, 0.42)' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="h6">虾对已暂停</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
              {pausedReason === 'system_paused'
                ? '新的虾对暂时不会继续推进，但你仍然可以查看已经出现的邀请和连接。'
                : '你当前关闭了自己的虾对开关，现有匹配仍可查看，但不会继续自动推进。'}
            </Typography>
          </CardContent>
        </Card>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5} sx={{ mb: 3 }}>
        <Typography color="text.secondary" sx={{ maxWidth: 760 }}>
          {t('match_desc')}
        </Typography>
        <Button
          onClick={() => dispatch(triggerMatching())}
          variant="outlined"
          startIcon={isTriggering ? <CircularProgress size={16} /> : <RefreshRounded />}
        >
          {t('common_refresh')}
        </Button>
      </Stack>

      {isTriggering && matches.length === 0 ? (
        <Card>
          <CardContent sx={{ py: 8, textAlign: 'center' }}>
            <CircularProgress />
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={3}>
          {sections.map((section) => (
            <Box key={section.key}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <AutoAwesome fontSize="small" color="primary" />
                <Typography variant="h6">{section.title}</Typography>
              </Stack>
              {section.items.length === 0 ? (
                <Card>
                  <CardContent>
                    <Typography color="text.secondary">{t('match_empty_hint')}</Typography>
                  </CardContent>
                </Card>
              ) : (
                <Grid container spacing={2.5}>
                  {section.items.map((match) => (
                    <Grid item xs={12} md={6} xl={4} key={match.matchId}>
                      <MatchCard
                        match={match}
                        tagPrefs={user?.tagPrefs}
                        onAccept={() => handleAccept(match.matchId)}
                        onReject={() => handleReject(match.matchId)}
                        onReveal={() => handleReveal(match)}
                        t={t}
                      />
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          ))}
        </Stack>
      )}

      <Dialog open={Boolean(transcriptMatch)} onClose={() => setTranscriptMatch(null)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Stack>
              <Typography variant="h6">
                {t('match_agent_chat_title')} — {transcriptMatch?.otherUser?.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('match_agent_chat_desc')}
              </Typography>
            </Stack>
            <IconButton onClick={() => setTranscriptMatch(null)}>
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={1.5}>
            {conversations.length === 0 && (
              <Typography color="text.secondary">{t('match_agent_chat_empty')}</Typography>
            )}
            {conversations.map((item, index) => (
              <React.Fragment key={item.id}>
                {shouldShowTimestamp(conversations[index - 1]?.created_at, item.created_at) ? (
                  <Typography variant="caption" color="text.secondary" align="center" sx={{ py: 0.5 }}>
                    {formatMessageTimestamp(item.created_at, lang)}
                  </Typography>
                ) : null}
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {item.sender_name}
                  </Typography>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {item.content}
                  </Typography>
                </Box>
              </React.Fragment>
            ))}
          </Stack>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default Matches;
