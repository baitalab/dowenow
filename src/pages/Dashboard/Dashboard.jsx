import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ChatBubbleOutline, ForumOutlined, TravelExploreRounded } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { getAgentProfile } from '../../store/aiAgentSlice';
import { getConnections, getUserMatches } from '../../store/matchSlice';
import { useLanguage } from '../../i18n/LanguageContext';

const InsightCard = ({ title, description, value, icon, footer }) => (
  <Card>
    <CardContent sx={{ p: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Box>
          <Typography variant="subtitle2" color="text.secondary">
            {title}
          </Typography>
          <Typography variant="h4" sx={{ mt: 1 }}>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: '16px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: '#fff',
          }}
        >
          {icon}
        </Box>
      </Stack>
      <Typography color="text.secondary" sx={{ mt: 1.5 }}>
        {description}
      </Typography>
      {footer}
    </CardContent>
  </Card>
);

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user } = useSelector((state) => state.auth);
  const { agentProfile } = useSelector((state) => state.aiAgent);
  const { userMatches, connections, invitations, pendingApprovals } = useSelector((state) => state.match);

  useEffect(() => {
    dispatch(getAgentProfile());
    dispatch(getUserMatches());
    dispatch(getConnections());
  }, [dispatch]);

  const learningProgress = agentProfile?.learning_progress || 0;
  const summary = agentProfile?.personality_traits?.summary || user?.bio || '';
  const signals = user?.interests || [];
  const coreTags = [
    user?.city ? { key: 'city', label: user.city } : null,
    user?.gender
      ? {
          key: 'gender',
          label:
            user.gender === 'male'
              ? t('auth_gender_male')
              : user.gender === 'female'
                ? t('auth_gender_female')
                : t('auth_gender_other'),
        }
      : null,
    user?.occupation ? { key: 'occupation', label: user.occupation } : null,
  ].filter(Boolean);
  const interestTags = signals.map((item) => ({ key: `interest-${item}`, label: item }));
  const identityTags = [...coreTags, ...interestTags];
  const openConnections = connections.length;
  const activeOpportunities = userMatches.filter((item) => item.status !== 'connected').length;
  const pendingCount = invitations.length + pendingApprovals.length;

  return (
    <Box>
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: { xs: 3, md: 4 } }}>
          <Typography variant="h3">{user?.name ? t('dash_welcome', { name: user.name }) : t('dash_welcome_default')}</Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1.25, maxWidth: 760 }}>
            {t('dash_intro')}
          </Typography>
          <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate('/chat')}>
            {t('dash_cta_button')}
          </Button>

          <Grid container spacing={2.5} sx={{ mt: 1.5 }}>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="subtitle1">{t('dash_identity_title')}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {summary || t('dash_identity_desc')}
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
                    {identityTags.length > 0 ? (
                      identityTags.map((item) => <Chip key={item.key} label={item.label} />)
                    ) : (
                      <Chip label={t('dash_identity_desc')} />
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="subtitle1">{t('dash_learning_title')}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {t('dash_learning_desc')}
                  </Typography>
                  <Typography variant="h3" sx={{ mt: 2 }}>
                    {learningProgress}%
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={learningProgress}
                    sx={{ mt: 2, height: 10, borderRadius: 999 }}
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <InsightCard
            title={t('dash_matches_title')}
            description={t('dash_matches_desc')}
            value={activeOpportunities}
            icon={<TravelExploreRounded />}
            footer={
              <Button sx={{ mt: 2 }} onClick={() => navigate('/matches')}>
                {t('dash_matches_button')}
              </Button>
            }
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <InsightCard
            title={t('dash_connections_title')}
            description={t('dash_connections_desc')}
            value={openConnections}
            icon={<ForumOutlined />}
            footer={
              <Typography color="text.secondary" sx={{ mt: 2 }}>
                {pendingCount > 0 ? `${pendingCount} ${t('dash_pending_label')}` : t('conn_empty_hint')}
              </Typography>
            }
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <InsightCard
            title={t('dash_cta_title')}
            description={t('dash_cta_desc')}
            value={signals.length || t('brand')}
            icon={<ChatBubbleOutline />}
            footer={
              <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate('/chat')}>
                {t('dash_cta_button')}
              </Button>
            }
          />
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
