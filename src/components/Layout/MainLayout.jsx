import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Divider,
  Select,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import {
  AutoAwesome,
  ChatBubbleOutline,
  HomeRounded,
  LightModeRounded,
  MenuRounded,
  NightlightRounded,
  NotificationsRounded,
  SettingsRounded,
  ShieldRounded,
  TravelExploreRounded,
} from '@mui/icons-material';
import { logout } from '../../store/authSlice';
import { getConnections } from '../../store/matchSlice';
import { LANGUAGES } from '../../i18n/translations';
import { useLanguage } from '../../i18n/LanguageContext';
import { useThemeMode } from '../../theme/ThemeModeContext';
import BrandMark from '../Brand/BrandMark';
import AnimalAvatar from '../Avatar/AnimalAvatar';
import {
  getUnreadConnections,
  loadUiState,
  markMatchSeen,
  markProfileNotificationSeen,
  syncProfileUiState,
} from '../../utils/uiState';

const CONNECTION_POLL_MS = 6000;

const MainLayout = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { connections, invitations, pendingApprovals } = useSelector((state) => state.match);
  const { lang, setLanguage, t } = useLanguage();
  const { mode, toggleMode } = useThemeMode();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notificationAnchor, setNotificationAnchor] = React.useState(null);
  const [uiState, setUiState] = React.useState(() => loadUiState(user?.id));

  React.useEffect(() => {
    setUiState(syncProfileUiState(user?.id, user));
  }, [user?.id, user?.bio, user?.interests]);

  React.useEffect(() => {
    const handleUiStateChange = (event) => {
      if (String(event.detail?.userId) === String(user?.id)) {
        setUiState(event.detail.nextState);
      }
    };

    window.addEventListener('friendshrimp-ui-state-changed', handleUiStateChange);
    return () => window.removeEventListener('friendshrimp-ui-state-changed', handleUiStateChange);
  }, [user?.id]);

  React.useEffect(() => {
    if (!user?.id) return undefined;
    dispatch(getConnections());
    const timer = window.setInterval(() => dispatch(getConnections()), CONNECTION_POLL_MS);
    return () => window.clearInterval(timer);
  }, [dispatch, user?.id]);

  const unreadConnections = React.useMemo(
    () => getUnreadConnections(connections, user?.id),
    [connections, user?.id, uiState]
  );
  const hasBioUpdate = uiState.profileSnapshot.bio !== uiState.profileSeen.bio;
  const hasInterestUpdate = uiState.profileSnapshot.interests !== uiState.profileSeen.interests;
  const invitationCount = invitations.length + pendingApprovals.length;
  const hasNotifications = unreadConnections.length > 0 || invitationCount > 0 || hasBioUpdate || hasInterestUpdate;

  const navItems = [
    { path: '/', label: t('nav_home'), icon: <HomeRounded /> },
    { path: '/chat', label: t('nav_chat'), icon: <AutoAwesome /> },
    { path: '/matches', label: t('nav_matches'), icon: <TravelExploreRounded /> },
    {
      path: '/connections',
      label: t('nav_connections'),
      icon: (
        <Badge color="error" variant="dot" invisible={unreadConnections.length === 0}>
          <ChatBubbleOutline />
        </Badge>
      ),
    },
    { path: '/settings', label: t('nav_settings'), icon: <SettingsRounded /> },
    ...(user?.isAdmin ? [{ path: '/admin', label: t('nav_admin'), icon: <ShieldRounded /> }] : []),
  ];

  const notifications = React.useMemo(() => {
    const items = unreadConnections.map((item) => ({
      id: `chat-${item.matchId}`,
      type: 'chat',
      title: `虾聊有新消息，来自${item.otherUser?.name || ''}`,
      subtitle: item.lastMessage?.content || '',
      matchId: item.matchId,
      createdAt: item.lastMessage?.created_at,
    }));

    invitations.forEach((item) => {
      items.push({
        id: `invite-${item.matchId}`,
        type: 'invite',
        title: `有新的连接邀请，来自${item.otherUser?.name || ''}`,
        subtitle: item.reason || item.otherUser?.summary || '',
        matchId: item.matchId,
      });
    });

    pendingApprovals.forEach((item) => {
      items.push({
        id: `pending-${item.matchId}`,
        type: 'pending',
        title: `${item.otherUser?.name || '对方'}已同意，等待你们开启聊天`,
        subtitle: item.reason || item.otherUser?.summary || '',
        matchId: item.matchId,
      });
    });

    if (hasBioUpdate) {
      items.push({
        id: 'bio-update',
        type: 'bio',
        title: '自我介绍有更新',
        subtitle: user?.bio || '',
      });
    }

    if (hasInterestUpdate) {
      items.push({
        id: 'interests-update',
        type: 'interests',
        title: '标签有更新',
        subtitle: (user?.interests || []).slice(0, 4).join('、'),
      });
    }

    return items;
  }, [hasBioUpdate, hasInterestUpdate, invitations, pendingApprovals, unreadConnections, user?.bio, user?.interests]);

  const openNotifications = (event) => setNotificationAnchor(event.currentTarget);
  const closeNotifications = () => setNotificationAnchor(null);

  const handleNotificationClick = (item) => {
    if (item.type === 'chat') {
      setUiState(markMatchSeen(user?.id, item.matchId, item.createdAt));
      navigate('/connections');
    } else if (item.type === 'invite' || item.type === 'pending') {
      navigate('/connections');
    } else if (item.type === 'bio' || item.type === 'interests') {
      setUiState(markProfileNotificationSeen(user?.id, item.type));
      navigate('/settings');
    }
    closeNotifications();
  };

  const navContent = (
    <Stack spacing={1.2} sx={{ p: 2 }}>
      {navItems.map((item) => {
        const active = location.pathname === item.path;
        return (
          <Button
            key={item.path}
            component={Link}
            to={item.path}
            startIcon={item.icon}
            onClick={() => setMobileOpen(false)}
            variant={active ? 'contained' : 'text'}
            color={active ? 'primary' : 'inherit'}
            sx={{
              justifyContent: 'flex-start',
              px: 1.8,
              py: 1.15,
              borderRadius: 3,
              color: active ? 'primary.contrastText' : 'text.primary',
            }}
          >
            {item.label}
          </Button>
        );
      })}
    </Stack>
  );

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar sx={{ gap: { xs: 1, md: 2 }, minHeight: { xs: 62, md: 78 }, px: { xs: 1.25, md: 2 } }}>
          <IconButton sx={{ display: { xs: 'inline-flex', md: 'none' } }} onClick={() => setMobileOpen(true)}>
            <MenuRounded />
          </IconButton>

          <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
            <BrandMark compact />
            <Box sx={{ ml: 1.25, display: { xs: 'none', lg: 'block' } }}>
              <Typography variant="body2" color="text.secondary">
                {t('brand_tagline')}
              </Typography>
            </Box>
          </Box>

          <Stack
            direction="row"
            spacing={0.75}
            sx={{
              display: { xs: 'none', md: 'flex' },
              ml: 1,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Button
                  key={item.path}
                  component={Link}
                  to={item.path}
                  startIcon={item.icon}
                  color={active ? 'primary' : 'inherit'}
                  variant={active ? 'contained' : 'text'}
                  sx={{
                    borderRadius: 999,
                    px: { md: 1.1, lg: 1.5 },
                    minWidth: 0,
                    fontSize: { md: 13, lg: 15 },
                    color: active ? 'primary.contrastText' : 'text.primary',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Stack>

          <Box sx={{ flexGrow: 1 }} />

          <IconButton
            aria-label="notifications"
            onClick={openNotifications}
            sx={{
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Badge color="error" variant="dot" invisible={!hasNotifications}>
              <NotificationsRounded />
            </Badge>
          </IconButton>

          <Select
            value={lang}
            size="small"
            onChange={(event) => setLanguage(event.target.value)}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              minWidth: 112,
              borderRadius: 999,
              bgcolor: 'background.paper',
              '& .MuiSelect-select': { py: 1, px: 1.5 },
            }}
          >
            {LANGUAGES.map((item) => (
              <MenuItem key={item.code} value={item.code}>
                {item.label}
              </MenuItem>
            ))}
          </Select>

          <IconButton
            aria-label={t('nav_theme_toggle')}
            onClick={toggleMode}
            sx={{
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            {mode === 'dark' ? <LightModeRounded /> : <NightlightRounded />}
          </IconButton>

          <Chip
            avatar={
              <AnimalAvatar avatarId={user?.avatarId} name={user?.name} size={32} />
            }
            label={user?.name || 'Guest'}
            variant="outlined"
            sx={{ display: { xs: 'none', lg: 'inline-flex' } }}
          />

          <Box
            sx={{
              display: { xs: 'inline-flex', sm: 'none' },
              p: 0.35,
              borderRadius: '50%',
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              backdropFilter: 'blur(18px)',
            }}
          >
            <AnimalAvatar avatarId={user?.avatarId} name={user?.name} size={32} />
          </Box>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              display: { xs: 'none', sm: 'inline-flex', lg: 'none' },
              maxWidth: 148,
              px: 0.8,
              py: 0.55,
              borderRadius: 999,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              backdropFilter: 'blur(18px)',
            }}
          >
            <AnimalAvatar avatarId={user?.avatarId} name={user?.name} size={32} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.1 }} noWrap>
                {user?.name || 'Guest'}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                虾在线
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="text"
            color="inherit"
            onClick={() => dispatch(logout())}
            sx={{ display: { xs: 'none', md: 'inline-flex' }, whiteSpace: 'nowrap' }}
          >
            {t('nav_logout')}
          </Button>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={notificationAnchor}
        open={Boolean(notificationAnchor)}
        onClose={closeNotifications}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            width: 320,
            mt: 1,
            borderRadius: 3,
          },
        }}
      >
        {notifications.length > 0 ? (
          <List sx={{ py: 0 }}>
            {notifications.map((item) => (
              <ListItemButton key={item.id} onClick={() => handleNotificationClick(item)}>
                <ListItemText
                  primary={item.title}
                  secondary={item.subtitle || '点击查看'}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: 700 }}
                  secondaryTypographyProps={{
                    fontSize: 12,
                    sx: {
                      display: '-webkit-box',
                      overflow: 'hidden',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    },
                  }}
                />
              </ListItemButton>
            ))}
          </List>
        ) : (
          <Box sx={{ px: 2, py: 1.75 }}>
            <Typography variant="body2" color="text.secondary">
              暂时没有新通知
            </Typography>
          </Box>
        )}
      </Menu>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }}>
        <Box sx={{ width: 280, minHeight: '100%', display: 'flex', flexDirection: 'column' }} onClick={() => setMobileOpen(false)}>
          <Box sx={{ p: 2 }}>
            <BrandMark />
          </Box>
          {navContent}
          <Box sx={{ mt: 'auto', px: 2, pb: 2 }} onClick={(event) => event.stopPropagation()}>
            <Divider sx={{ mb: 2 }} />
            <Select
              fullWidth
              value={lang}
              size="small"
              onChange={(event) => setLanguage(event.target.value)}
              sx={{
                mb: 1.5,
                borderRadius: 999,
                bgcolor: 'background.paper',
              }}
            >
              {LANGUAGES.map((item) => (
                <MenuItem key={item.code} value={item.code}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
            <Button fullWidth variant="outlined" onClick={() => dispatch(logout())}>
              {t('nav_logout')}
            </Button>
          </Box>
        </Box>
      </Drawer>

      <Box sx={{ maxWidth: 1360, mx: 'auto', px: { xs: 1.25, sm: 2, md: 4 }, py: { xs: 1.25, md: 4 } }}>
        <Outlet />
      </Box>
    </Box>
  );
};

export default MainLayout;
