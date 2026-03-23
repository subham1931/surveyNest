import type { ReactNode } from 'react';
import { AppBar, Box, Toolbar, Typography } from '@mui/material';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';

interface MainTabNavbarProps {
  rightActions?: ReactNode;
}

const MainTabNavbar: React.FC<MainTabNavbarProps> = ({ rightActions }) => (
  <AppBar
    position="sticky"
    color="transparent"
    elevation={0}
    sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
  >
    <Toolbar sx={{ minHeight: 60, gap: 0.5 }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: 1.2,
          bgcolor: '#e8f1ff',
          color: '#2f80ed',
          display: 'grid',
          placeItems: 'center',
          mr: 0.6
        }}
      >
        <DashboardRoundedIcon fontSize="small" />
      </Box>
      <Typography
        variant="h6"
        fontWeight={700}
        sx={{ flexGrow: 1, color: '#111827', fontSize: '1.25rem' }}
      >
        SurveyNest
      </Typography>
      {rightActions}
    </Toolbar>
  </AppBar>
);

export default MainTabNavbar;
