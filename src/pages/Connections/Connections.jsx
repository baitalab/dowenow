import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CheckRounded,
  DeleteOutlineRounded,
  EditOutlined,
  ForumRounded,
  MoreHorizRounded,
  CloseRounded,
  SendRounded,
  SyncRounded,
} from '@mui/icons-material';
import { getConnections, getMatchConversations } from '../../store/matchSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import matchService from '../../services/matchService';
import AnimalAvatar from '../../components/Avatar/AnimalAvatar';
import { loadUiState, markMatchSeen, setLastSelectedMatchId } from '../../utils/uiState';
import { formatMessageTimestamp, shouldShowTimestamp } from '../../utils/messageTime';
import { guestDemoConnections } from '../../data/guestDemo';

const POLL_INTERVAL_MS = 6000;

const ListCard = ({ item, active, subtitle, sectionLabel, onClick }) => (
  <Button
    fullWidth
    variant={active ? 'contained' : 'text'}
    color={active ? 'primary' : 'inherit'}
    onClick={onClick}
    sx={{
      justifyContent: 'flex-start',
      borderRadius: 4,
      px: 2,
      py: 1.5,
      color: active ? 'primary.contrastText' : 'text.primary',
    }}
  >
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
      <AnimalAvatar avatarId={item.otherUser?.avatarId} name={item.otherUser?.name} />
      <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <Typography noWrap>{item.note || item.otherUser?.name}</Typography>
        <Typography variant="body2" color={active ? 'inherit' : 'text.secondary'} noWrap>
          {item.note ? `${item.otherUser?.name} · ${subtitle}` : subtitle}
        </Typography>
      </Box>
      {sectionLabel ? (
        <Chip
          size="small"
          label={sectionLabel}
          color={active ? 'primary' : 'primary'}
          variant={active ? 'filled' : 'outlined'}
          sx={{
            flexShrink: 0,
            ...(active
              ? {
                  bgcolor: 'rgba(255,255,255,0.18)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.32)',
                  '& .MuiChip-label': { fontWeight: 700 },
                }
              : {
                  '& .MuiChip-label': { fontWeight: 700 },
                }),
          }}
        />
      ) : null}
    </Stack>
  </Button>
);

const ChatBubble = ({ mine, avatarId, name, content, agent }) => (
  <Stack direction="row" spacing={1.2} justifyContent={mine ? 'flex-end' : 'flex-start'}>
    {!mine && (
      <AnimalAvatar
        avatarId={agent ? '' : avatarId}
        name={name}
        size={34}
        sx={agent ? { bgcolor: 'grey.400', filter: 'grayscale(0.15)' } : {}}
      />
    )}
    <Card
      variant="outlined"
      sx={{
        maxWidth: '75%',
        px: 2,
        py: 1.2,
        bgcolor: mine ? 'primary.main' : 'background.paper',
        color: mine ? '#fff' : 'text.primary',
        opacity: agent ? 0.72 : 1,
        borderStyle: agent ? 'dashed' : 'solid',
      }}
    >
      <Typography sx={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{content}</Typography>
    </Card>
  </Stack>
);

const Connections = () => {
  const dispatch = useDispatch();
  const { t, lang } = useLanguage();
  const { user } = useSelector((state) => state.auth);
  const { connections, invitations, pendingApprovals, isLoading, conversations } = useSelector((state) => state.match);
  const [selectedId, setSelectedId] = useState(null);
  const [humanMessages, setHumanMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const scrollRef = useRef(null);
  const endRef = useRef(null);
  const [stickToBottom, setStickToBottom] = useState(true);
  const previousSelectedIdRef = useRef(null);
  const [actionsAnchor, setActionsAnchor] = useState(null);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const userId = user?.id;
  const isGuest = Boolean(user?.isGuest);
  const [guestNotice, setGuestNotice] = useState('');

  useEffect(() => {
    if (isGuest) return;
    dispatch(getConnections());
  }, [dispatch, isGuest]);

  const items = useMemo(
    () =>
      isGuest
        ? guestDemoConnections.map((item) => ({ ...item, _section: 'connected' }))
        : [
            ...invitations.map((item) => ({ ...item, _section: 'invitation' })),
            ...pendingApprovals.map((item) => ({ ...item, _section: 'pending' })),
            ...connections.map((item) => ({ ...item, _section: 'connected' })),
          ],
    [connections, invitations, isGuest, pendingApprovals]
  );

  useEffect(() => {
    if (!selectedId && items.length > 0) {
      const lastSelected = loadUiState(userId).lastSelectedMatchId;
      const preferredId = items.some((item) => item.matchId === lastSelected)
        ? lastSelected
        : items[0].matchId;
      setSelectedId(preferredId);
    }
    if (selectedId && !items.some((item) => item.matchId === selectedId)) {
      setSelectedId(items[0]?.matchId || null);
    }
  }, [items, selectedId, userId]);

  const selected = items.find((item) => item.matchId === selectedId) || null;

  useEffect(() => {
    if (!selectedId || !userId) return;
    setLastSelectedMatchId(userId, selectedId);
  }, [selectedId, userId]);

  useEffect(() => {
    if (!selected?.matchId) return;
    if (previousSelectedIdRef.current !== selected.matchId) {
      setStickToBottom(true);
      previousSelectedIdRef.current = selected.matchId;
    }
  }, [selected?.matchId]);

  // Fetch both human + agent messages when a match is selected, and poll when tab visible
  useEffect(() => {
    if (isGuest) return undefined;
    let cancelled = false;
    let timer = null;

    const fetchMessages = async () => {
      if (!selected) {
        setHumanMessages([]);
        return;
      }
      if (selected.status !== 'connected') {
        setHumanMessages([]);
        return;
      }
      setLoadingMessages(true);
      try {
        const response = await matchService.getDirectMessages(selected.matchId);
        if (!cancelled) {
          setHumanMessages(response.data || []);
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    };

    const startPolling = () => {
      if (timer || !selected) return;
      timer = window.setInterval(fetchMessages, POLL_INTERVAL_MS);
    };
    const stopPolling = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    // Fetch agent transcript once on selection (shown before divider)
    if (selected) {
      dispatch(getMatchConversations(selected.matchId));
    }

    fetchMessages();
    if (document.visibilityState === 'visible') startPolling();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchMessages();
        startPolling();
      } else {
        stopPolling();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [selected, dispatch, isGuest]);

  useEffect(() => {
    if (!selected || !userId) return;
    const lastMessage = selected.lastMessage;
    if (lastMessage?.created_at && String(lastMessage.sender_user_id) !== String(userId)) {
      markMatchSeen(userId, selected.matchId, lastMessage.created_at);
    }
  }, [selected, userId]);

  useEffect(() => {
    if (!stickToBottom) return;
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: 'smooth',
    });
  }, [humanMessages, conversations, stickToBottom]);

  const refreshConnections = () => dispatch(getConnections());

  const handleOpenActions = (event) => {
    setActionsAnchor(event.currentTarget);
  };

  const handleCloseActions = () => {
    setActionsAnchor(null);
  };

  const handleOpenNoteDialog = () => {
    setNoteDraft(selected?.note || '');
    setNoteDialogOpen(true);
    handleCloseActions();
  };

  const handleSaveNote = async () => {
    if (!selected) return;
    if (isGuest) {
      setGuestNotice(t('guest_action_blocked'));
      setNoteDialogOpen(false);
      return;
    }
    await matchService.updateConnectionNote(selected.matchId, noteDraft);
    setNoteDialogOpen(false);
    dispatch(getConnections());
  };

  const handleDeleteConnection = async () => {
    if (!selected) return;
    if (isGuest) {
      setGuestNotice(t('guest_action_blocked'));
      setDeleteDialogOpen(false);
      return;
    }
    await matchService.deleteConnection(selected.matchId);
    setDeleteDialogOpen(false);
    dispatch(getConnections());
  };

  const handleAcceptInvite = async () => {
    if (!selected) return;
    if (isGuest) {
      setGuestNotice(t('guest_action_blocked'));
      return;
    }
    await matchService.acceptInvite(selected.matchId);
    dispatch(getConnections());
  };

  const handleRejectInvite = async () => {
    if (!selected) return;
    if (isGuest) {
      setGuestNotice(t('guest_action_blocked'));
      return;
    }
    await matchService.rejectMatch(selected.matchId);
    dispatch(getConnections());
  };

  const handleSendMessage = async () => {
    if (!selected) return;
    if (isGuest) {
      setGuestNotice(t('guest_action_blocked'));
      return;
    }
    const content = messageInput.trim();
    if (!content) return;

    // Optimistic update
    const temp = {
      id: `tmp-${Date.now()}`,
      sender_user_id: user?.id,
      content,
      created_at: new Date().toISOString(),
      _pending: true,
    };
    setHumanMessages((prev) => [...prev, temp]);
    setMessageInput('');
    setStickToBottom(true);

    try {
      const response = await matchService.sendDirectMessage(selected.matchId, content);
      setHumanMessages((prev) =>
        prev.map((msg) => (msg.id === temp.id ? response.data : msg))
      );
    } catch (err) {
      setHumanMessages((prev) =>
        prev.map((msg) => (msg.id === temp.id ? { ...msg, _failed: true } : msg))
      );
    }
  };

  // Combined timeline: agent conversations (before divider) + human messages (after)
  const timeline = useMemo(() => {
    if (!selected) return [];
    if (isGuest) {
      return [
        ...selected.agentConversations.map((msg) => ({
          key: `a-${msg.id}`,
          agent: true,
          mine: msg.sender_name === '你的虾',
          name: msg.sender_name,
          content: msg.content,
          isMe: msg.sender_name === '你的虾',
          timestamp: msg.created_at,
        })),
        ...(selected.directMessages.length > 0 ? [{ key: 'divider', divider: true }] : []),
        ...selected.directMessages.map((msg) => ({
          key: `h-${msg.id}`,
          agent: false,
          mine: msg.sender_user_id === 'guest-self',
          name: msg.sender_user_id === 'guest-self' ? user?.name : selected.otherUser?.name,
          content: msg.content,
          pending: false,
          failed: false,
          timestamp: msg.created_at,
        })),
      ];
    }
    return [
      ...conversations.map((msg) => ({
        key: `a-${msg.id}`,
        agent: true,
        mine: false,
        name: msg.sender_name,
        content: msg.content,
        isMe: msg.sender_name === user?.name,
        timestamp: msg.created_at,
      })),
      ...(selected.status === 'connected' && conversations.length > 0 ? [{ key: 'divider', divider: true }] : []),
      ...humanMessages.map((msg) => ({
        key: `h-${msg.id}`,
        agent: false,
        mine: msg.sender_user_id === user?.id,
        name: msg.sender_user_id === user?.id ? user?.name : selected.otherUser?.name,
        content: msg.content,
        pending: msg._pending,
        failed: msg._failed,
        timestamp: msg.created_at,
      })),
    ];
  }, [conversations, humanMessages, isGuest, selected, user]);

  const selectedSectionLabel = selected?._section
    ? selected._section === 'invitation'
      ? t('conn_invitations')
      : selected._section === 'pending'
        ? t('conn_waiting')
        : t('conn_connected')
    : '';

  return (
    <Box>
      {isLoading && items.length === 0 && <LinearProgress sx={{ mb: 2 }} />}
      {isGuest ? (
        <Card sx={{ mb: 2.5, border: '1px solid rgba(96, 165, 250, 0.28)' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="h6">{t('conn_guest_title')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
              {t('conn_guest_desc')}
            </Typography>
          </CardContent>
        </Card>
      ) : null}

      <Typography color="text.secondary" sx={{ mb: 2.25, fontSize: { xs: 14, md: 15 }, lineHeight: 1.8 }}>
        {t('conn_desc')}
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '340px minmax(0, 1fr)' },
          gap: 2.5,
          minHeight: '72vh',
        }}
      >
        <Card sx={{ minHeight: 0 }}>
          <CardContent sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="h6">{t('conn_title')}</Typography>
              <IconButton onClick={isGuest ? () => setGuestNotice(t('guest_action_blocked')) : refreshConnections}>
                <SyncRounded />
              </IconButton>
            </Stack>

            <Stack spacing={1.2}>
              {items.length === 0 && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography color="text.secondary">{t('conn_empty_hint')}</Typography>
                  </CardContent>
                </Card>
              )}
              {items.map((item) => (
                <ListCard
                  key={item.matchId}
                  item={item}
                  active={selectedId === item.matchId}
                  subtitle={item.lastMessage?.content || item.reason || ''}
                  sectionLabel={
                    item._section === 'invitation'
                      ? t('conn_invitations')
                      : item._section === 'pending'
                        ? t('conn_waiting')
                        : t('conn_connected')
                  }
                  onClick={() => setSelectedId(item.matchId)}
                />
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ minHeight: 0 }}>
          <CardContent sx={{ p: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
            {!selected ? (
              <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 4 }}>
                <Stack alignItems="center" spacing={1}>
                  <ForumRounded sx={{ fontSize: 44, color: 'text.disabled' }} />
                  <Typography color="text.secondary">{t('conn_panel_hint')}</Typography>
                </Stack>
              </Box>
            ) : (
              <>
                <Box sx={{ px: 3, py: 2.25 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                        <Stack direction="row" spacing={1.2} alignItems="center">
                          <AnimalAvatar
                            avatarId={selected.otherUser?.avatarId}
                            name={selected.otherUser?.name}
                            size={42}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="h6" noWrap>
                              {selected.note || selected.otherUser?.name}
                            </Typography>
                            {selected.note ? (
                              <Typography variant="body2" color="text.secondary" noWrap>
                                {selected.otherUser?.name}
                              </Typography>
                            ) : null}
                          </Box>
                        </Stack>
                      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                        {selected.otherUser?.summary || selected.reason}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {selected.status === 'connected' && !isGuest ? (
                        <IconButton onClick={handleOpenActions}>
                          <MoreHorizRounded />
                        </IconButton>
                      ) : null}
                      {selectedSectionLabel ? <Chip label={selectedSectionLabel} variant="outlined" /> : null}
                      <Chip label={`${selected.matchRate}%`} color="primary" />
                    </Stack>
                  </Stack>
                </Box>
                <Divider />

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
                    height: { xs: 420, md: 520 },
                    overflow: 'auto',
                    overscrollBehavior: 'contain',
                    p: 2.5,
                    bgcolor: 'background.default',
                  }}
                >
                  <Stack spacing={1.4}>
                    {loadingMessages && timeline.length === 0 && <LinearProgress />}
                    {timeline.length === 0 && !loadingMessages && (
                      <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                        {selected.status === 'connected' ? t('conn_no_messages') : t('conn_locked')}
                      </Typography>
                    )}
                    {timeline.map((item) => {
                      if (item.divider) {
                        return (
                          <Stack
                            key={item.key}
                            direction="row"
                            alignItems="center"
                            spacing={1.5}
                            sx={{ my: 1, opacity: 0.55 }}
                          >
                            <Divider sx={{ flex: 1 }} />
                            <Typography variant="caption" color="text.secondary">
                              {t('conn_timeline_divider')}
                            </Typography>
                            <Divider sx={{ flex: 1 }} />
                          </Stack>
                        );
                      }
                      const previousTimelineItem = timeline
                        .slice(0, timeline.indexOf(item))
                        .reverse()
                        .find((candidate) => !candidate.divider);
                      // For agent messages, determine whose agent it was
                      const mine = item.agent ? item.isMe : item.mine;
                      return (
                        <React.Fragment key={item.key}>
                          {shouldShowTimestamp(previousTimelineItem?.timestamp, item.timestamp) && item.timestamp ? (
                            <Typography variant="caption" color="text.secondary" align="center" sx={{ py: 0.5 }}>
                              {formatMessageTimestamp(item.timestamp, lang)}
                            </Typography>
                          ) : null}
                          <ChatBubble
                            mine={mine}
                            avatarId={item.agent ? '' : selected.otherUser?.avatarId}
                            name={item.name}
                            content={item.content}
                            agent={item.agent}
                          />
                        </React.Fragment>
                      );
                    })}
                    <div ref={endRef} />
                  </Stack>
                </Box>

                <Divider />
                {selected.status === 'connected' ? (
                  <Box sx={{ p: 2 }}>
                    <Stack direction="row" spacing={1.5}>
                      <TextField
                        fullWidth
                        multiline
                        maxRows={4}
                        value={messageInput}
                        onChange={(event) => setMessageInput(event.target.value)}
                        placeholder={isGuest ? t('guest_action_blocked') : t('conn_message_placeholder')}
                        disabled={isGuest}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleSendMessage();
                          }
                        }}
                      />
                      <IconButton
                        onClick={handleSendMessage}
                        disabled={isGuest}
                        sx={{ alignSelf: 'flex-end', bgcolor: 'primary.main', color: '#fff' }}
                      >
                        <SendRounded />
                      </IconButton>
                    </Stack>
                    {(isGuest || guestNotice) && (
                      <Typography color="text.secondary" sx={{ mt: 1.25, fontSize: 13 }}>
                        {guestNotice || t('guest_action_blocked')}
                      </Typography>
                    )}
                  </Box>
                ) : (
                  <Box sx={{ p: 2.5 }}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="subtitle1">
                          {selected.myAccepted ? t('match_waiting_them') : t('conn_accept_title')}
                        </Typography>
                        <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.75 }}>
                          {selected.myAccepted ? t('conn_locked') : t('conn_accept_desc')}
                        </Typography>
                        {!selected.myAccepted ? (
                          <Stack direction="row" spacing={1.2} sx={{ mt: 2 }}>
                            <Button variant="contained" startIcon={<CheckRounded />} onClick={handleAcceptInvite}>
                              {t('common_accept')}
                            </Button>
                            <Button variant="outlined" color="inherit" startIcon={<CloseRounded />} onClick={handleRejectInvite}>
                              {t('common_reject')}
                            </Button>
                          </Stack>
                        ) : null}
                      </CardContent>
                    </Card>
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      <Menu anchorEl={actionsAnchor} open={Boolean(actionsAnchor)} onClose={handleCloseActions}>
        <MenuItem onClick={handleOpenNoteDialog}>
          <EditOutlined fontSize="small" sx={{ mr: 1 }} />
          {t('conn_edit_note')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDeleteDialogOpen(true);
            handleCloseActions();
          }}
          sx={{ color: 'error.main' }}
        >
          <DeleteOutlineRounded fontSize="small" sx={{ mr: 1 }} />
          {t('conn_delete_friend')}
        </MenuItem>
      </Menu>

      <Dialog open={noteDialogOpen} onClose={() => setNoteDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('conn_edit_note')}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            sx={{ mt: 1 }}
            label={t('conn_note_label')}
            placeholder={t('conn_note_placeholder')}
            value={noteDraft}
            onChange={(event) => setNoteDraft(event.target.value.slice(0, 40))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNoteDialogOpen(false)}>{t('common_cancel')}</Button>
          <Button variant="contained" onClick={handleSaveNote}>
            {t('common_save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('conn_delete_confirm_title')}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">{t('conn_delete_confirm_desc')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>{t('common_cancel')}</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConnection}>
            {t('conn_delete_friend')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Connections;
