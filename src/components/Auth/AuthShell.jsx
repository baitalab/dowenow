import React, { useMemo } from 'react';
import { Box, Card, IconButton, MenuItem, Select, Stack, Typography } from '@mui/material';
import { LightModeRounded, NightlightRounded } from '@mui/icons-material';
import BrandMark from '../Brand/BrandMark';
import AuthNetworkSphere from './AuthNetworkSphere';
import { LANGUAGES } from '../../i18n/translations';
import { useLanguage } from '../../i18n/LanguageContext';
import { useThemeMode } from '../../theme/ThemeModeContext';

const AuthStoryBlocks = () => {
  const { t } = useLanguage();

  const sections = useMemo(
    () => [
      { title: t('auth_story_1_title'), body: t('auth_story_1_body') },
      { title: t('auth_story_2_title'), body: t('auth_story_2_body') },
      { title: t('auth_story_3_title'), body: t('auth_story_3_body') },
    ],
    [t]
  );

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
      {sections.map((section) => (
        <Box
          key={section.title}
          sx={{
            flex: 1,
            p: 2.25,
            borderRadius: '22px',
            border: '1px solid',
            borderColor: 'divider',
            background: 'rgba(255,255,255,0.04)',
            backdropFilter: 'blur(18px)',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {section.title}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.8, fontSize: 14 }}>
            {section.body}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
};

const AuthShell = ({ title, description, children }) => {
  const { t, lang, setLanguage } = useLanguage();
  const { mode, toggleMode } = useThemeMode();

  return (
    <Box sx={{ maxWidth: 1360, mx: 'auto', px: { xs: 1.25, md: 3 }, py: { xs: 2, md: 4 } }}>
      <Box sx={{ mb: { xs: 2, md: 3 }, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <BrandMark />
        <Box sx={{ flexGrow: 1 }} />
        <IconButton
          aria-label="Toggle theme"
          onClick={toggleMode}
          sx={{
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          {mode === 'dark' ? <LightModeRounded /> : <NightlightRounded />}
        </IconButton>
        <Select
          value={lang}
          size="small"
          onChange={(event) => setLanguage(event.target.value)}
          sx={{
            minWidth: 116,
            borderRadius: 999,
            bgcolor: 'background.paper',
            '& .MuiSelect-select': { py: 0.95, px: 1.5 },
          }}
        >
          {LANGUAGES.map((item) => (
            <MenuItem key={item.code} value={item.code}>
              {item.label}
            </MenuItem>
          ))}
        </Select>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0,1fr) 460px' },
          gap: { xs: 2, lg: 3 },
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: { xs: 'none', lg: 'block' }, minWidth: 0 }}>
          <Stack spacing={2.5} sx={{ minHeight: 560, justifyContent: 'center' }}>
            <Box sx={{ maxWidth: 620 }}>
              <Typography
                variant="overline"
                sx={{ color: 'primary.main', letterSpacing: '0.22em', fontWeight: 700 }}
              >
                {t('auth_story_eyebrow')}
              </Typography>
              <Typography
                variant="h2"
                sx={{ mt: 1.25, fontSize: { lg: '3.6rem', xl: '4rem' }, lineHeight: 1.02, letterSpacing: '-0.055em' }}
              >
                {title}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 560, fontSize: 16, lineHeight: 1.85 }}>
                {description}
              </Typography>
            </Box>
            <AuthNetworkSphere />
          </Stack>
        </Box>

        <Card
          sx={{
            width: '100%',
            maxWidth: { xs: '100%', lg: 460 },
            justifySelf: { lg: 'end' },
            p: { xs: 0.5, md: 1 },
          }}
        >
          {children}
        </Card>
      </Box>

      <Box sx={{ mt: { xs: 2, md: 3 } }}>
        <Typography
          variant="overline"
          sx={{ color: 'primary.main', letterSpacing: '0.22em', fontWeight: 700 }}
        >
          {t('auth_story_eyebrow')}
        </Typography>
        <Typography variant="h4" sx={{ mt: 1, maxWidth: 860 }}>
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1.25, maxWidth: 980, lineHeight: 1.9 }}>
          {description}
        </Typography>
        <Box sx={{ mt: 2 }}>
          <AuthStoryBlocks />
        </Box>
      </Box>
    </Box>
  );
};

export default AuthShell;
