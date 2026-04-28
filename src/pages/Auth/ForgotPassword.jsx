import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useLanguage } from '../../i18n/LanguageContext';
import AuthShell from '../../components/Auth/AuthShell';
import authService from '../../services/authService';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    email: '',
    verificationCode: '',
    password: '',
    confirmPassword: '',
  });
  const [sendingCode, setSendingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!countdown) return undefined;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const storyDescription = useMemo(() => t('auth_story_description'), [t]);

  const handleSendCode = async () => {
    if (!formData.email) {
      setError(t('auth_email_required'));
      return;
    }

    setError('');
    setSuccess('');
    setSendingCode(true);
    try {
      const res = await authService.sendVerificationCode({
        email: formData.email,
        purpose: 'reset_password',
      });
      setSuccess(res.data.message);
      setCountdown(60);
    } catch (err) {
      setError(err.message || t('auth_code_send_failed'));
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError(t('auth_password_mismatch'));
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await authService.resetPassword(formData);
      setSuccess(res.data.message);
      window.setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setError(err.message || t('auth_reset_failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title={t('auth_forgot_title')} description={storyDescription}>
          <Stack spacing={3} sx={{ p: { xs: 2.5, md: 4 } }}>
            <Box>
              <Typography variant="h3" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, lineHeight: 1.05 }}>
                {t('auth_forgot_heading')}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.25 }}>
                {t('auth_forgot_supporting')}
              </Typography>
            </Box>

            {error ? <Alert severity="error">{error}</Alert> : null}
            {success ? <Alert severity="success">{success}</Alert> : null}

            <Stack component="form" spacing={2} onSubmit={handleSubmit}>
              <TextField
                label={t('auth_email')}
                type="email"
                value={formData.email}
                onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
                required
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                <TextField
                  label={t('auth_verification_code')}
                  value={formData.verificationCode}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, verificationCode: event.target.value }))
                  }
                  required
                  fullWidth
                />
                <Button
                  type="button"
                  variant="outlined"
                  onClick={handleSendCode}
                  disabled={sendingCode || countdown > 0}
                  sx={{ minWidth: { sm: 132 } }}
                >
                  {sendingCode ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : countdown > 0 ? (
                    `${countdown}s`
                  ) : (
                    t('auth_send_code')
                  )}
                </Button>
              </Stack>

              <TextField
                label={t('auth_new_password')}
                type="password"
                value={formData.password}
                onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
                required
              />
              <TextField
                label={t('auth_confirm_password')}
                type="password"
                value={formData.confirmPassword}
                onChange={(event) =>
                  setFormData((prev) => ({ ...prev, confirmPassword: event.target.value }))
                }
                required
              />

              <Button type="submit" variant="contained" size="large" disabled={submitting}>
                {submitting ? <CircularProgress size={22} color="inherit" /> : t('auth_reset_password')}
              </Button>
            </Stack>

            <Stack direction="row" justifyContent="space-between" sx={{ fontSize: 14 }}>
              <Box component={Link} to="/login" sx={{ color: 'text.secondary' }}>
                {t('auth_back_login')}
              </Box>
              <Box component={Link} to="/register" sx={{ color: 'primary.main', fontWeight: 700 }}>
                {t('auth_register_now')}
              </Box>
            </Stack>
          </Stack>
    </AuthShell>
  );
};

export default ForgotPassword;
