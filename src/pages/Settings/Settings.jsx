import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Box,
  ButtonBase,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { AutoAwesomeRounded, ContentCopyRounded, DeleteForeverRounded, SaveRounded } from '@mui/icons-material';
import { clearAiProfile, getProfile, updateProfile } from '../../store/authSlice';
import { getAgentProfile, getConversationHistory } from '../../store/aiAgentSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import aiAgentService from '../../services/aiAgentService';
import authService from '../../services/authService';
import AnimalAvatar from '../../components/Avatar/AnimalAvatar';
import { ANIMAL_AVATARS } from '../../data/animalAvatars';

const DEFAULT_TAG_PREFS = { city: true, gender: true, occupation: true, interest: true };

const ModeSwitchRow = ({ checked, onChange, label }) => (
  <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: -0.5 }}>
    <FormControlLabel
      control={<Switch size="small" checked={checked} onChange={onChange} />}
      label={label}
      sx={{ m: 0 }}
    />
  </Box>
);

const Settings = () => {
  const dispatch = useDispatch();
  const { t } = useLanguage();
  const { user, isLoading } = useSelector((state) => state.auth);
  const { agentProfile } = useSelector((state) => state.aiAgent);
  const isGuest = Boolean(user?.isGuest);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    shrimpId: user?.shrimpId || '',
    bio: user?.bio || '',
    city: user?.city || '',
    occupation: user?.occupation || '',
    gender: user?.gender || '',
    socialPreference: user?.socialPreference || 'similar',
    avatarId: user?.avatarId || '',
    avatarSource: user?.avatarSource || 'ai',
    profileModes: {
      bio: user?.profileModes?.bio || 'auto',
      city: user?.profileModes?.city || 'auto',
      occupation: user?.profileModes?.occupation || 'auto',
    },
  });
  const [tagPrefs, setTagPrefs] = useState({ ...DEFAULT_TAG_PREFS, ...(user?.tagPrefs || {}) });
  const [clearOpen, setClearOpen] = useState(false);
  const [clearedAlert, setClearedAlert] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    dispatch(getProfile());
    dispatch(getAgentProfile());
  }, [dispatch]);

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      shrimpId: user?.shrimpId || '',
      bio: user?.bio || '',
      city: user?.city || '',
      occupation: user?.occupation || '',
      gender: user?.gender || '',
      socialPreference: user?.socialPreference || 'similar',
      avatarId: user?.avatarId || '',
      avatarSource: user?.avatarSource || 'ai',
      profileModes: {
        bio: user?.profileModes?.bio || 'auto',
        city: user?.profileModes?.city || 'auto',
        occupation: user?.profileModes?.occupation || 'auto',
      },
    });
    setTagPrefs({ ...DEFAULT_TAG_PREFS, ...(user?.tagPrefs || {}) });
  }, [user]);

  const handleSave = () => {
    if (isGuest) {
      setAvatarNotice(t('guest_settings_locked'));
      return;
    }
    dispatch(
      updateProfile({
        name: formData.name,
        shrimpId: formData.shrimpId,
        profile: {
          bio: formData.bio,
          interests: user?.interests || [],
          city: formData.city,
          occupation: formData.occupation,
          gender: formData.gender,
        },
        socialPreference: formData.socialPreference,
        profileModes: formData.profileModes,
        tagPrefs,
        avatarId: formData.avatarId,
        avatarSource: formData.avatarSource,
      })
    );
  };

  const handleAvatarSelect = (avatarId) => {
    setFormData((prev) => ({
      ...prev,
      avatarId,
      avatarSource: 'manual',
    }));
    setAvatarNotice(t('set_avatar_manual_current'));
    setAvatarDialogOpen(false);
  };

  const handleRefreshAvatar = async () => {
    setAvatarBusy(true);
    try {
      await aiAgentService.recommendAvatar();
      await dispatch(getProfile());
      setAvatarNotice(t('set_avatar_refreshed'));
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleTagToggle = (key) => (event) => {
    if (isGuest) {
      setAvatarNotice(t('guest_settings_locked'));
      return;
    }
    const next = { ...tagPrefs, [key]: event.target.checked };
    setTagPrefs(next);
    dispatch(updateProfile({ tagPrefs: next }));
  };

  const handleClearProfile = async () => {
    if (isGuest) {
      setClearOpen(false);
      setAvatarNotice(t('guest_settings_locked'));
      return;
    }
    setClearOpen(false);
    await dispatch(clearAiProfile());
    // Refresh AI agent state after wipe
    dispatch(getAgentProfile());
    dispatch(getConversationHistory());
    setClearedAlert(true);
    window.setTimeout(() => setClearedAlert(false), 3000);
  };

  const inferredSummary = agentProfile?.personality_traits?.summary || '';
  const inferredMbti = agentProfile?.personality_traits?.mbti || '';
  const inferredTopics = user?.interests || [];
  const makeModeHandler = (field) => (event) => {
    const checked = event.target.checked;
    setFormData((prev) => ({
      ...prev,
      profileModes: {
        ...prev.profileModes,
        [field]: checked ? 'auto' : 'manual',
      },
    }));
  };

  const handleCopyUid = async () => {
    if (!user?.publicId) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(user.publicId);
      } else {
        const input = document.createElement('textarea');
        input.value = user.publicId;
        input.setAttribute('readonly', 'true');
        input.style.position = 'absolute';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setAvatarNotice(t('set_uid_copied'));
    } catch {
      setAvatarNotice(t('set_uid_copy_failed'));
    }
  };

  const closePasswordDialog = (force = false) => {
    if (passwordBusy && !force) return;
    setPasswordDialogOpen(false);
    setPasswordError('');
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
  };

  const handleChangePassword = async () => {
    const currentPassword = passwordForm.currentPassword.trim();
    const newPassword = passwordForm.newPassword.trim();
    const confirmPassword = passwordForm.confirmPassword.trim();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('请完整填写当前密码、新密码和确认密码');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t('auth_password_mismatch'));
      return;
    }

    setPasswordBusy(true);
    setPasswordError('');
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setPasswordNotice('密码已更新，下次登录请使用新密码');
      closePasswordDialog(true);
    } catch (error) {
      setPasswordError(error.message || '修改密码失败，请稍后再试');
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.2fr 0.8fr' }, gap: 2.5 }}>
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h6">{t('set_profile')}</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {t('set_desc')}
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<SaveRounded />}
              onClick={handleSave}
              disabled={isLoading || isGuest}
              sx={{ flexShrink: 0 }}
            >
              {t('set_save')}
            </Button>
          </Stack>

          {isGuest ? (
            <Alert severity="info" sx={{ mb: 2 }}>
              {t('guest_settings_avatar_only')}
            </Alert>
          ) : null}

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2.5 }}>
            <AnimalAvatar avatarId={formData.avatarId} name={formData.name || user?.name} size={68} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6">{t('set_avatar')}</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {t('set_avatar_desc')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  color={formData.avatarSource === 'manual' ? 'primary' : 'default'}
                  label={
                    formData.avatarSource === 'manual'
                      ? t('set_avatar_manual_current')
                      : t('set_avatar_ai_current')
                  }
                />
                <Button variant="outlined" size="small" onClick={() => setAvatarDialogOpen(true)}>
                  {t('set_avatar_choose')}
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AutoAwesomeRounded />}
                  onClick={handleRefreshAvatar}
                  disabled={avatarBusy}
                >
                  {t('set_avatar_ai_pick')}
                </Button>
              </Stack>
            </Box>
          </Stack>

          {avatarNotice && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {avatarNotice}
            </Alert>
          )}

          <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
              {`UID: ${user?.publicId || '—'}`}
            </Typography>
            <Button
              size="small"
              variant="text"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={handleCopyUid}
              disabled={!user?.publicId}
            >
              {t('set_uid_copy')}
            </Button>
          </Stack>
          <Stack spacing={2} sx={{ mt: 3 }}>
            <TextField
              label={t('set_shrimp_id')}
              value={formData.shrimpId}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  shrimpId: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20),
                }))
              }
              helperText={t('set_shrimp_id_hint')}
              disabled={isGuest}
            />

            <TextField
              label={t('set_nickname')}
              value={formData.name}
              onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
              disabled={isGuest}
            />

            <TextField
              label={t('set_bio')}
              value={formData.bio}
              onChange={(event) => setFormData((prev) => ({ ...prev, bio: event.target.value }))}
              placeholder={t('set_bio_hint')}
              multiline
              minRows={5}
              disabled={isGuest || formData.profileModes.bio === 'auto'}
            />
            <ModeSwitchRow
              checked={formData.profileModes.bio === 'auto'}
              onChange={makeModeHandler('bio')}
              label={t('set_mode_auto')}
            />

            <TextField
              label={t('set_city')}
              value={formData.city}
              onChange={(event) => setFormData((prev) => ({ ...prev, city: event.target.value }))}
              disabled={isGuest || formData.profileModes.city === 'auto'}
            />
            <ModeSwitchRow
              checked={formData.profileModes.city === 'auto'}
              onChange={makeModeHandler('city')}
              label={t('set_mode_auto')}
            />

            <TextField
              label={t('set_occupation')}
              value={formData.occupation}
              onChange={(event) => setFormData((prev) => ({ ...prev, occupation: event.target.value }))}
              disabled={isGuest || formData.profileModes.occupation === 'auto'}
            />
            <ModeSwitchRow
              checked={formData.profileModes.occupation === 'auto'}
              onChange={makeModeHandler('occupation')}
              label={t('set_mode_auto')}
            />

            <FormControl>
              <InputLabel>{t('set_gender')}</InputLabel>
              <Select
                label={t('set_gender')}
                value={formData.gender}
                onChange={(event) => setFormData((prev) => ({ ...prev, gender: event.target.value }))}
                disabled={isGuest}
              >
                <MenuItem value="">{t('set_gender_unspecified')}</MenuItem>
                <MenuItem value="male">{t('auth_gender_male')}</MenuItem>
                <MenuItem value="female">{t('auth_gender_female')}</MenuItem>
                <MenuItem value="other">{t('auth_gender_other')}</MenuItem>
              </Select>
            </FormControl>

            <FormControl>
              <InputLabel>{t('set_social_mode')}</InputLabel>
              <Select
                label={t('set_social_mode')}
                value={formData.socialPreference}
                onChange={(event) =>
                  setFormData((prev) => ({ ...prev, socialPreference: event.target.value }))
                }
                disabled={isGuest}
              >
                <MenuItem value="similar">{t('set_similar')}</MenuItem>
                <MenuItem value="different">{t('set_different')}</MenuItem>
              </Select>
            </FormControl>

          </Stack>
        </CardContent>
      </Card>

      <Stack spacing={2.5}>
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6">{t('set_ai_profile')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {t('set_ai_profile_desc')}
            </Typography>

            {clearedAlert && (
              <Alert severity="success" sx={{ mt: 2 }}>
                {t('set_clear_done')}
              </Alert>
            )}

            <Typography variant="subtitle2" sx={{ mt: 3 }}>
              {t('set_inferred_summary')}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {inferredSummary || t('chat_welcome')}
            </Typography>

            {inferredMbti && (
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Chip label={`MBTI · ${inferredMbti}`} color="primary" size="small" />
              </Stack>
            )}

            <Typography variant="subtitle2" sx={{ mt: 3 }}>
              {t('set_inferred_interests')}
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
              {inferredTopics.length > 0 ? (
                inferredTopics.map((item) => <Chip key={item} label={item} size="small" />)
              ) : (
                <Chip label={t('set_ai_profile_desc')} size="small" />
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6">{t('set_tag_prefs')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {isGuest ? t('guest_settings_locked') : t('set_tag_prefs_desc')}
            </Typography>
            <Stack sx={{ mt: 1.5 }}>
              <FormControlLabel
                control={<Switch checked={tagPrefs.city !== false} onChange={handleTagToggle('city')} disabled={isGuest} />}
                label={t('set_tag_city')}
              />
              <FormControlLabel
                control={<Switch checked={tagPrefs.gender !== false} onChange={handleTagToggle('gender')} disabled={isGuest} />}
                label={t('set_tag_gender')}
              />
              <FormControlLabel
                control={<Switch checked={tagPrefs.occupation !== false} onChange={handleTagToggle('occupation')} disabled={isGuest} />}
                label={t('set_tag_occupation')}
              />
              <FormControlLabel
                control={<Switch checked={tagPrefs.interest !== false} onChange={handleTagToggle('interest')} disabled={isGuest} />}
                label={t('set_tag_interest')}
              />
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6">{t('set_membership')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {t('set_current_plan')}: {user?.subscription_status === 'premium' ? t('nav_premium') : t('nav_free')}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.25 }}>
              {t('set_upgrade')}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6">{t('admin_password')}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {isGuest ? t('guest_settings_locked') : '先验证当前密码，再设置新的登录密码。'}
            </Typography>
            {passwordNotice && (
              <Alert severity="success" sx={{ mt: 2 }}>
                {passwordNotice}
              </Alert>
            )}
            <Button variant="outlined" sx={{ mt: 2 }} onClick={() => setPasswordDialogOpen(true)} disabled={isGuest}>
              {t('admin_password')}
            </Button>
          </CardContent>
        </Card>

        <Card sx={{ borderColor: 'error.main', borderWidth: 1, borderStyle: 'solid' }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" color="error">
              {t('set_danger_zone')}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {t('set_clear_desc')}
            </Typography>
            <Button
              color="error"
              variant="contained"
              startIcon={<DeleteForeverRounded />}
              sx={{ mt: 2 }}
              onClick={() => setClearOpen(true)}
              disabled={isGuest}
            >
              {t('set_clear_button')}
            </Button>
          </CardContent>
        </Card>
      </Stack>

      <Dialog open={avatarDialogOpen} onClose={() => setAvatarDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('set_avatar')}</DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
              gap: 1.25,
              mt: 1,
            }}
          >
            {ANIMAL_AVATARS.map((avatar) => {
              const selected = formData.avatarId === avatar.id;
              return (
                <ButtonBase
                  key={avatar.id}
                  onClick={() => handleAvatarSelect(avatar.id)}
                  sx={{
                    width: '100%',
                    borderRadius: '50%',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    p: 0.5,
                    opacity: selected ? 1 : 0.88,
                    transform: selected ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.18s ease, opacity 0.18s ease',
                  }}
                >
                  <AnimalAvatar
                    avatarId={avatar.id}
                    name={avatar.label}
                    size={58}
                    sx={selected ? { boxShadow: '0 0 0 3px rgba(143, 183, 255, 0.28)' } : {}}
                  />
                </ButtonBase>
              );
            })}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAvatarDialogOpen(false)}>{t('common_cancel')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={clearOpen} onClose={() => setClearOpen(false)}>
        <DialogTitle>{t('set_clear_confirm_title')}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t('set_clear_confirm_desc')}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearOpen(false)}>{t('common_cancel')}</Button>
          <Button color="error" variant="contained" onClick={handleClearProfile}>
            {t('set_clear_button')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={passwordDialogOpen} onClose={() => closePasswordDialog()} maxWidth="xs" fullWidth>
        <DialogTitle>{t('admin_password')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {passwordError ? <Alert severity="error">{passwordError}</Alert> : null}
            <TextField
              fullWidth
              label="当前密码"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({ ...prev, currentPassword: event.target.value }))
              }
            />
            <TextField
              fullWidth
              label={t('auth_new_password')}
              type="password"
              value={passwordForm.newPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))
              }
            />
            <TextField
              fullWidth
              label={t('auth_confirm_password')}
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({ ...prev, confirmPassword: event.target.value }))
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => closePasswordDialog()} disabled={passwordBusy}>
            {t('common_cancel')}
          </Button>
          <Button variant="contained" onClick={handleChangePassword} disabled={passwordBusy}>
            {t('admin_save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Settings;
