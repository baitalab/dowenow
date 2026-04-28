import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { register, reset } from '../../store/authSlice';
import { useLanguage } from '../../i18n/LanguageContext';
import AuthShell from '../../components/Auth/AuthShell';
import authService from '../../services/authService';

const REGISTER_DRAFT_KEY = 'auth-register-draft';
const RESEND_INTERVAL_SECONDS = 60;

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isLoading, isError, isSuccess, message } = useSelector((state) => state.auth);
  const [formData, setFormData] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
      if (!raw) {
        return {
          name: '',
          email: '',
          verificationCode: '',
          gender: '',
          password: '',
          confirmPassword: '',
        };
      }

      const saved = JSON.parse(raw);
      return {
        name: saved.formData?.name || '',
        email: saved.formData?.email || '',
        verificationCode: saved.formData?.verificationCode || '',
        gender: saved.formData?.gender || '',
        password: saved.formData?.password || '',
        confirmPassword: saved.formData?.confirmPassword || '',
      };
    } catch {
      return {
        name: '',
        email: '',
        verificationCode: '',
        gender: '',
        password: '',
        confirmPassword: '',
      };
    }
  });
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      const resendAvailableAt = Number(saved?.resendAvailableAt || 0);
      if (!resendAvailableAt) return 0;
      return Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000));
    } catch {
      return 0;
    }
  });
  const [localError, setLocalError] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      return saved?.localError || '';
    } catch {
      return '';
    }
  });
  const [localSuccess, setLocalSuccess] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      return saved?.localSuccess || '';
    } catch {
      return '';
    }
  });
  const [resendAvailableAt, setResendAvailableAt] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      return Number(saved?.resendAvailableAt || 0);
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    dispatch(reset());
  }, [dispatch]);

  useEffect(() => {
    const draft = {
      formData,
      localError,
      localSuccess,
      resendAvailableAt,
    };
    window.sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draft));
  }, [formData, localError, localSuccess, resendAvailableAt]);

  useEffect(() => {
    if (!isSuccess) return;
    window.sessionStorage.removeItem(REGISTER_DRAFT_KEY);
    navigate('/');
  }, [isSuccess, navigate]);

  useEffect(() => {
    if (!resendAvailableAt) {
      if (countdown !== 0) setCountdown(0);
      return undefined;
    }

    const tick = () => {
      const next = Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000));
      setCountdown(next);
      if (next === 0) {
        setResendAvailableAt(0);
      }
    };

    tick();
    if (Date.now() >= resendAvailableAt) return undefined;
    const timer = window.setTimeout(tick, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, resendAvailableAt]);

  const storyDescription = useMemo(() => t('auth_story_description'), [t]);

  const handleSendCode = async () => {
    if (!formData.email) {
      setLocalError(t('auth_email_required'));
      return;
    }

    setSendingCode(true);
    setLocalError('');
    setLocalSuccess('');
    try {
      const res = await authService.sendVerificationCode({
        email: formData.email,
        purpose: 'register',
      });
      setLocalSuccess(res.data.message);
      setLocalError('');
      const nextResendAvailableAt = Date.now() + RESEND_INTERVAL_SECONDS * 1000;
      setResendAvailableAt(nextResendAvailableAt);
      setCountdown(RESEND_INTERVAL_SECONDS);
    } catch (err) {
      setLocalError(err.message || t('auth_code_send_failed'));
    } finally {
      setSendingCode(false);
    }
  };

  return (
    <AuthShell title={t('auth_register_title')} description={storyDescription}>
      <Stack spacing={3} sx={{ p: { xs: 2.5, md: 4 } }}>
        <Box>
          <Typography variant="h3" sx={{ fontSize: { xs: '2rem', md: '2.8rem' }, lineHeight: 1.03 }}>
            {t('auth_register_heading')}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1.25 }}>
            {t('auth_register_supporting')}
          </Typography>
        </Box>

        {isError ? <Alert severity="error">{message}</Alert> : null}
        {localError ? <Alert severity="error">{localError}</Alert> : null}
        {localSuccess ? <Alert severity="success">{localSuccess}</Alert> : null}

        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            event.preventDefault();
            setLocalError('');
            if (formData.password !== formData.confirmPassword) {
              setLocalError(t('auth_password_mismatch'));
              return;
            }
            if (!formData.gender) {
              setLocalError(t('auth_gender_required'));
              return;
            }

            dispatch(
              register({
                name: formData.name,
                email: formData.email,
                password: formData.password,
                verificationCode: formData.verificationCode,
                gender: formData.gender,
              })
            );
          }}
        >
          <TextField
            label={t('auth_nickname')}
            value={formData.name}
            onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
            required
          />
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

          <FormControl required>
            <FormLabel sx={{ fontSize: 14, mb: 0.5 }}>{t('auth_gender')}</FormLabel>
            <RadioGroup
              row
              value={formData.gender}
              onChange={(event) => setFormData((prev) => ({ ...prev, gender: event.target.value }))}
            >
              <FormControlLabel value="male" control={<Radio size="small" />} label={t('auth_gender_male')} />
              <FormControlLabel value="female" control={<Radio size="small" />} label={t('auth_gender_female')} />
              <FormControlLabel value="other" control={<Radio size="small" />} label={t('auth_gender_other')} />
            </RadioGroup>
          </FormControl>

          <TextField
            label={t('auth_password')}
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

          <Button type="submit" variant="contained" size="large" disabled={isLoading}>
            {isLoading ? <CircularProgress size={22} color="inherit" /> : t('auth_register')}
          </Button>
        </Stack>

        <Stack direction="row" justifyContent="space-between" sx={{ fontSize: 14 }}>
          <Box component={Link} to="/login" sx={{ color: 'text.secondary' }}>
            {t('auth_has_account')}
          </Box>
          <Box component={Link} to="/login" sx={{ color: 'primary.main', fontWeight: 700 }}>
            {t('auth_login_now')}
          </Box>
        </Stack>
      </Stack>
    </AuthShell>
  );
};

export default Register;
