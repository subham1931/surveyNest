import { Box, LinearProgress, Typography } from '@mui/material';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import './SplashScreen.css';

const SplashScreen: React.FC = () => (
  <div className="splash-screen" role="status" aria-live="polite" aria-label="Loading SurveyNest">
    <div className="splash-card">
      <Box className="splash-logo">
        <FavoriteBorderRoundedIcon fontSize="large" />
        <PriorityHighRoundedIcon className="splash-logo-alert" />
      </Box>
      <Typography component="h1" className="splash-title">
        SurveyNest
      </Typography>
      <Typography className="splash-subtitle">Field Survey & Participant Tracker</Typography>
      <Typography className="splash-status">Initializing modules...</Typography>
      <LinearProgress variant="indeterminate" className="splash-progress" />
      <Typography className="splash-footer">Powered by SurveyNest</Typography>
    </div>
  </div>
);

export default SplashScreen;
