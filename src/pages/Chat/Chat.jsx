import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { AutoAwesome, SendRounded } from '@mui/icons-material';
import { getAgentProfile, getConversationHistory, sendMessage } from '../../store/aiAgentSlice';
import { getProfile, updateProfile } from '../../store/authSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatMessageTimestamp, shouldShowTimestamp } from '../../utils/messageTime';

const LEARNING_THRESHOLD = 30;
const CHAT_HISTORY_POLL_MS = 12000;

const dimensionColorMap = {
  identity: '#3b82f6',
  rhythm: '#8b5cf6',
  interests: '#10b981',
  personality: '#f59e0b',
  preference: '#ef4444',
};

const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <Stack direction="row" spacing={1.2} justifyContent={isUser ? 'flex-end' : 'flex-start'}>
      {!isUser && (
        <Avatar sx={{ bgcolor: 'primary.main', color: '#fff' }}>
          <AutoAwesome fontSize="small" />
        </Avatar>
      )}
      <Paper
        sx={{
          maxWidth: '76%',
          px: 2,
          py: 1.25,
          borderRadius: isUser ? '16px 16px 6px 16px' : '16px 16px 16px 6px',
          bgcolor: isUser ? 'primary.main' : 'background.paper',
          color: isUser ? '#fff' : 'text.primary',
          opacity: message._failed ? 0.55 : 1,
        }}
      >
        <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{message.content}</Typography>
      </Paper>
    </Stack>
  );
};

const Chat = () => {
  const dispatch = useDispatch();
  const { t, lang } = useLanguage();
  const [input, setInput] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const endRef = useRef(null);
  const scrollRef = useRef(null);
  const [stickToBottom, setStickToBottom] = useState(true);
  const { conversationHistory, agentProfile, isSending, isError, message } = useSelector((state) => state.aiAgent);
  const user = useSelector((state) => state.auth.user);
  const isGuest = Boolean(user?.isGuest);
  const guestMessageLimit = user?.guestMessageLimit || 0;
  const guestMessageCount = user?.guestMessageCount || 0;
  const guestRemaining = Math.max(0, guestMessageLimit - guestMessageCount);

  const learningProgress = agentProfile?.learning_progress || 0;
  const progressDimensions = agentProfile?.progress_dimensions || [];
  const canToggle = learningProgress >= LEARNING_THRESHOLD;
  const allowMatching = user?.allowMatching !== false;

  useEffect(() => {
    dispatch(getAgentProfile());
    dispatch(getConversationHistory());
  }, [dispatch]);

  useEffect(() => {
    const refresh = () => {
      dispatch(getConversationHistory());
    };

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        refresh();
      }
    }, CHAT_HISTORY_POLL_MS);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refresh();
      }
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!stickToBottom) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [conversationHistory, isSending, stickToBottom]);

  const messages = useMemo(() => {
    if (conversationHistory.length > 0) return conversationHistory;
    return [{ role: 'assistant', content: t('chat_welcome') }];
  }, [conversationHistory, t]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || isSending) return;
    setStickToBottom(true);
    setInput('');
    const result = await dispatch(sendMessage(content));
    if (sendMessage.fulfilled.match(result)) {
      dispatch(getConversationHistory());
      dispatch(getAgentProfile());
    }
    dispatch(getProfile());
  };

  const handleToggleMatching = (event) => {
    if (!canToggle) return;
    dispatch(updateProfile({ allowMatching: event.target.checked }));
  };

  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 2.25, fontSize: { xs: 14, md: 15 }, lineHeight: 1.8 }}>
        {t('chat_desc')}
      </Typography>

      <GridLayout>
        <Card sx={{ minHeight: 0 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1">{t('chat_title')}</Typography>
            <Typography variant="h3" sx={{ mt: 3 }}>
              {learningProgress}%
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {t('chat_progress')}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={learningProgress}
              sx={{ mt: 2, height: 10, borderRadius: 999 }}
            />
            <Stack spacing={1.2} sx={{ mt: 2.25 }}>
              {progressDimensions.map((item) => (
                <Box key={item.key}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.6 }}>
                    <Typography variant="body2">{t(`chat_dim_${item.key}`)}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.progress}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={item.progress}
                    sx={{
                      height: 8,
                      borderRadius: 999,
                      bgcolor: 'rgba(148, 163, 184, 0.22)',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 999,
                        backgroundColor: dimensionColorMap[item.key] || '#3b82f6',
                      },
                    }}
                  />
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: { xs: 2, md: 3 }, minHeight: 0, flex: 1 }}>
            <Stack direction="row" justifyContent="flex-end" alignItems="center">
              {isGuest && (
                <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>
                  {t('chat_guest_quota', { remaining: guestRemaining, limit: guestMessageLimit })}
                </Typography>
              )}
              <Tooltip title={canToggle ? t('chat_shrimp_out_tooltip') : t('chat_shrimp_out_locked')} placement="top">
                <FormControlLabel
                  control={
                    <Switch
                      checked={canToggle && allowMatching}
                      onChange={handleToggleMatching}
                      disabled={!canToggle || isGuest}
                      size="small"
                    />
                  }
                  label={
                    <Typography variant="caption" color="text.secondary">
                      {t('chat_shrimp_out')}
                    </Typography>
                  }
                  sx={{ mr: 0 }}
                />
              </Tooltip>
            </Stack>

            <Box
              ref={scrollRef}
              onScroll={(event) => {
                const element = event.currentTarget;
                const nearBottom =
                  element.scrollHeight - element.scrollTop - element.clientHeight < 64;
                setStickToBottom(nearBottom);
              }}
              sx={{
                flex: '0 0 auto',
                height: { xs: 440, md: 520 },
                overflow: 'auto',
                pr: 1,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.default',
                p: 2,
              }}
            >
              <Stack spacing={1.6}>
                {messages.map((message, index) => (
                  <React.Fragment key={`${message.timestamp || index}-${index}`}>
                    {shouldShowTimestamp(messages[index - 1]?.timestamp, message.timestamp) && message.timestamp ? (
                      <Typography variant="caption" color="text.secondary" align="center" sx={{ py: 0.5 }}>
                        {formatMessageTimestamp(message.timestamp, lang)}
                      </Typography>
                    ) : null}
                    <MessageBubble message={message} />
                  </React.Fragment>
                ))}
                {isSending && (
                  <Stack direction="row" spacing={1.2}>
                    <Avatar sx={{ bgcolor: 'primary.main', color: '#fff' }}>
                      <AutoAwesome fontSize="small" />
                    </Avatar>
                    <Paper sx={{ px: 2, py: 1.4, borderRadius: '16px 16px 16px 6px' }}>
                      <CircularProgress size={18} />
                    </Paper>
                  </Stack>
                )}
                <div ref={endRef} />
              </Stack>
            </Box>

            <Stack direction="row" spacing={1.5}>
              <Box sx={{ flex: 1 }}>
                <TextField
                  fullWidth
                  multiline
                  maxRows={4}
                  value={input}
                  placeholder={isGuest ? t('chat_guest_input') : t('chat_input')}
                  onChange={(event) => setInput(event.target.value)}
                  onCompositionStart={() => setIsComposing(true)}
                  onCompositionEnd={() => setIsComposing(false)}
                  onKeyDown={(event) => {
                    if (event.nativeEvent?.isComposing || isComposing || event.keyCode === 229) {
                      return;
                    }
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      handleSend();
                    }
                  }}
                />
                {(isGuest || isError) && (
                  <Alert severity={isError ? 'warning' : 'info'} sx={{ mt: 1.25 }}>
                    {isError ? message : t('chat_guest_notice')}
                  </Alert>
                )}
              </Box>
              <IconButton
                onClick={handleSend}
                disabled={!input.trim() || isSending}
                sx={{ alignSelf: 'flex-end', bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
              >
                <SendRounded />
              </IconButton>
            </Stack>
          </CardContent>
        </Card>
      </GridLayout>
    </Box>
  );
};

const GridLayout = ({ children }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', lg: '320px minmax(0, 1fr)' },
      gap: 2.5,
      alignItems: 'stretch',
    }}
  >
    {children}
  </Box>
);

export default Chat;
