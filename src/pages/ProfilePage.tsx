import {
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography
} from '@mui/material';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import AppBottomTabs from '../components/AppBottomTabs';
import MainTabNavbar from '../components/MainTabNavbar';
import { useSurveyStore } from '../store/useSurveyStore';

const ProfilePage: React.FC = () => {
  const { logout } = useSurveyStore();

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <MainTabNavbar />

      <Container maxWidth="sm" sx={{ py: 2.5 }}>
        <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 2.5 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar sx={{ width: 62, height: 62, bgcolor: '#e8f1ff', color: '#2f80ed' }}>SO</Avatar>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Survey Officer
              </Typography>
              <Typography variant="body2" color="text.secondary">
                officer@surveynest.app
              </Typography>
              <Typography variant="caption" color="text.secondary">
                South Field Unit • Active
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, mt: 1.5 }}>
          <List disablePadding>
            <ListItemButton>
              <BadgeRoundedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText primary="Officer ID" secondary="SO-2026-118" />
              <ChevronRightRoundedIcon sx={{ color: '#9ca3af' }} />
            </ListItemButton>
            <Divider />
            <ListItemButton>
              <PlaceRoundedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText primary="Assigned Region" secondary="Zone 3 - Urban North" />
              <ChevronRightRoundedIcon sx={{ color: '#9ca3af' }} />
            </ListItemButton>
            <Divider />
            <ListItemButton>
              <AccountCircleOutlinedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText primary="Account Settings" secondary="Privacy, language, notifications" />
              <ChevronRightRoundedIcon sx={{ color: '#9ca3af' }} />
            </ListItemButton>
          </List>
        </Paper>

        <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 2, mt: 1.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<LogoutRoundedIcon />}
            fullWidth
            onClick={logout}
          >
            Log out
          </Button>
        </Paper>
      </Container>

      <AppBottomTabs activeTab="profile" />
    </Box>
  );
};

export default ProfilePage;
