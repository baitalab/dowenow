import React from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';
import BrandMark from '../Brand/BrandMark';
import AuthNetworkSphere from './AuthNetworkSphere';

const AuthStoryPanel = ({ eyebrow, title, description, sections }) => (
  <Card
    sx={{
      height: '100%',
      p: { xs: 2.5, md: 4 },
      background:
        'linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.05)), linear-gradient(180deg, rgba(10,16,28,0.92), rgba(7,12,21,0.86))',
      border: '1px solid rgba(162, 194, 255, 0.18)',
      overflow: 'hidden',
      position: 'relative',
    }}
  >
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(circle at 20% 18%, rgba(146, 188, 255, 0.22), transparent 30%), radial-gradient(circle at 80% 82%, rgba(146, 188, 255, 0.16), transparent 24%)',
        pointerEvents: 'none',
      }}
    />

    <Stack spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
      <BrandMark />
      <Box>
        <Typography
          variant="overline"
          sx={{ color: 'rgba(166, 197, 255, 0.88)', letterSpacing: '0.22em', fontWeight: 700 }}
        >
          {eyebrow}
        </Typography>
        <Typography
          variant="h2"
          sx={{
            mt: 1.25,
            fontSize: { xs: '2rem', md: '3.5rem' },
            lineHeight: 1.05,
            letterSpacing: '-0.05em',
            maxWidth: 680,
          }}
        >
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 620, fontSize: { xs: 14, md: 16 } }}>
          {description}
        </Typography>
      </Box>

      <AuthNetworkSphere />

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
        {sections.map((section) => (
          <Box
            key={section.title}
            sx={{
              flex: 1,
              p: 2,
              borderRadius: '22px',
              border: '1px solid rgba(162, 194, 255, 0.16)',
              background: 'rgba(255,255,255,0.04)',
              backdropFilter: 'blur(18px)',
            }}
          >
            <Typography variant="subtitle2" sx={{ color: '#f7fbff', fontWeight: 700 }}>
              {section.title}
            </Typography>
            <Typography sx={{ mt: 1, color: 'rgba(198, 211, 230, 0.82)', lineHeight: 1.8, fontSize: 14 }}>
              {section.body}
            </Typography>
          </Box>
        ))}
      </Stack>
    </Stack>
  </Card>
);

export default AuthStoryPanel;
