import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { guestLogin, login, reset } from '../../store/authSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import AuthShell from '../../components/Auth/AuthShell';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isLoading, isError, isAuthenticated, message } = useSelector((state) => state.auth);
  const [formData, setFormData] = useState({ email: '', password: '' });

  useEffect(() => {
    dispatch(reset());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) navigate('/');
  }, [isAuthenticated, navigate]);

  const storyDescription = useMemo(() => t('auth_story_description'), [t]);

  return (
    <AuthShell title={t('auth_login_title')} description={storyDescription}>
          <Stack spacing={3} sx={{ p: { xs: 2.5, md: 4 } }}>
            <Box>
              <Typography variant="h3" sx={{ fontSize: { xs: '2rem', md: '2.8rem' }, lineHeight: 1.03 }}>
                {t('auth_login_heading')}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.25 }}>
                {t('auth_login_supporting')}
              </Typography>
            </Box>

            {isError ? <Alert severity="error">{message}</Alert> : null}

            <Stack
              component="form"
              spacing={2}
              onSubmit={(event) => {
                event.preventDefault();
                dispatch(login(formData));
              }}
            >
              <TextField
                label={t('auth_account')}
                placeholder={t('auth_account_hint')}
                value={formData.email}
                onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
                required
              />
              <TextField
                label={t('auth_password')}
                type="password"
                value={formData.password}
                onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
                required
              />

              <Button type="submit" variant="contained" size="large" disabled={isLoading}>
                {isLoading ? <CircularProgress size={22} color="inherit" /> : t('auth_login')}
              </Button>

              <Button
                type="button"
                variant="text"
                size="large"
                disabled={isLoading}
                onClick={() => dispatch(guestLogin())}
                sx={{
                  color: 'text.secondary',
                  bgcolor: 'rgba(148, 163, 184, 0.12)',
                  borderRadius: 999,
                  '&:hover': { bgcolor: 'rgba(148, 163, 184, 0.18)' },
                }}
              >
                {t('auth_guest_login')}
              </Button>
            </Stack>

            <Stack direction="row" justifyContent="space-between" sx={{ pt: 0.25, fontSize: 14 }}>
              <Box component={Link} to="/forgot-password" sx={{ color: 'text.secondary' }}>
                {t('auth_forgot_password')}
              </Box>
              <Box component={Link} to="/register" sx={{ color: 'primary.main', fontWeight: 700 }}>
                {t('auth_register_now')}
              </Box>
            </Stack>

            <Box
              sx={{
                p: 2.25,
                borderRadius: '22px',
                border: '1px solid',
                borderColor: 'divider',
                background: 'rgba(255,255,255,0.03)',
              }}
            >
              <Typography variant="subtitle2">{t('auth_how_title')}</Typography>
              <Stack spacing={1} sx={{ mt: 1.2 }}>
                <Typography variant="body2" color="text.secondary">
                  {t('auth_how_1')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('auth_how_2')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('auth_how_3')}
                </Typography>
              </Stack>
            </Box>
          </Stack>
    </AuthShell>
  );
};

export default Login;
