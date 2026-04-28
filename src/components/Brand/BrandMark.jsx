import React from 'react';
import { Box, Typography } from '@mui/material';
import { useLanguage } from '../../i18n/LanguageContext';

const ShrimpLogo = ({ size = 44 }) => (
  <Box
    component="svg"
    viewBox="0 0 256 256"
    aria-hidden="true"
    sx={{
      width: size,
      height: size,
      display: 'block',
      filter: 'drop-shadow(0 10px 24px rgba(31, 79, 163, 0.22))',
    }}
  >
    <defs>
      <linearGradient id="brand-bg" x1="36" y1="28" x2="220" y2="228" gradientUnits="userSpaceOnUse">
        <stop stopColor="#7EA9FF" />
        <stop offset="1" stopColor="#1F4FA3" />
      </linearGradient>
      <linearGradient id="brand-shell" x1="88" y1="84" x2="178" y2="178" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F7FAFF" />
        <stop offset="1" stopColor="#D9E6FF" />
      </linearGradient>
    </defs>
    <rect x="16" y="16" width="224" height="224" rx="68" fill="url(#brand-bg)" />
    <path
      d="M71 138C71 104.311 98.311 77 132 77C157.643 77 179.59 92.865 188.589 115.288C189.935 118.642 187.394 122.188 183.779 122.188H137.768C121.882 122.188 109 135.07 109 150.955V168.62C109 171.447 106.798 173.79 103.98 173.607C85.448 172.403 71 156.996 71 138Z"
      fill="url(#brand-shell)"
    />
    <path
      d="M186 124C186 152.166 163.166 175 135 175H118.5C114.358 175 111 171.642 111 167.5C111 163.358 114.358 160 118.5 160H135C154.882 160 171 143.882 171 124C171 119.858 174.358 116.5 178.5 116.5C182.642 116.5 186 119.858 186 124Z"
      fill="#F7FAFF"
    />
    <circle cx="149" cy="106" r="8" fill="#5F7FBE" />
    <path
      d="M95 180C95 173.925 99.925 169 106 169H158C164.075 169 169 173.925 169 180C169 186.075 164.075 191 158 191H106C99.925 191 95 186.075 95 180Z"
      fill="#F7FAFF"
      fillOpacity="0.92"
    />
    <path d="M88 157C88 151.477 92.477 147 98 147H116V165H98C92.477 165 88 160.523 88 157Z" fill="#D9E6FF" />
  </Box>
);

const BrandMark = ({ compact = false }) => {
  const { t } = useLanguage();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: compact ? 1 : 1.5 }}>
      <ShrimpLogo size={compact ? 36 : 44} />
      <Box>
        <Typography variant={compact ? 'subtitle1' : 'h6'} sx={{ fontWeight: 800, lineHeight: 1.1 }}>
          {t('brand')}
        </Typography>
      </Box>
    </Box>
  );
};

export default BrandMark;
