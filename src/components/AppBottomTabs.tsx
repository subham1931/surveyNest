import {
  BottomNavigation,
  BottomNavigationAction
} from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import DialpadRoundedIcon from '@mui/icons-material/DialpadRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import { useHistory } from 'react-router-dom';

type BottomTabKey = 'programs' | 'participants' | 'reports' | 'dialer' | 'history' | 'profile';

interface AppBottomTabsProps {
  activeTab?: BottomTabKey;
}

const AppBottomTabs: React.FC<AppBottomTabsProps> = ({ activeTab = 'programs' }) => {
  const history = useHistory();
  const selectedIndex =
    activeTab === 'dialer' ? 1 : activeTab === 'history' ? 2 : activeTab === 'profile' ? 3 : 0;
  const tabRoutes = ['/', '/dialer', '/history', '/profile'] as const;

  return (
    <BottomNavigation
      value={selectedIndex}
      showLabels
      onChange={(_, nextIndex: number) => {
        const targetPath = tabRoutes[nextIndex] ?? '/';
        if (nextIndex === selectedIndex) {
          // Force route-level refresh when tapping active tab again.
          history.replace({
            pathname: targetPath,
            search: `?refresh=${Date.now()}`
          });
          return;
        }
        history.push(targetPath);
      }}
      sx={{
        position: 'fixed',
        bottom: 10,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(92vw, 420px)',
        height: 72,
        borderRadius: 2.5,
        border: '1px solid #e6eaf0',
        bgcolor: '#ffffff',
        px: 0.5,
        boxShadow: '0 10px 30px rgba(17, 24, 39, 0.08)',
        zIndex: 1000
      }}
    >
      <BottomNavigationAction
        label="Programs"
        icon={<HomeRoundedIcon sx={{ fontSize: 22 }} />}
        sx={{
          minWidth: 0,
          flex: 1,
          color: '#6b7280',
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.76rem',
            mt: 0.2
          },
          '&.Mui-selected': {
            color: '#2f80ed'
          },
          '&.Mui-selected .MuiBottomNavigationAction-label': {
            fontWeight: 700
          }
        }}
      />
      <BottomNavigationAction
        label="Dialer"
        icon={<DialpadRoundedIcon sx={{ fontSize: 22 }} />}
        sx={{
          minWidth: 0,
          flex: 1,
          color: '#6b7280',
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.76rem',
            mt: 0.2
          },
          '&.Mui-selected': {
            color: '#2f80ed'
          },
          '&.Mui-selected .MuiBottomNavigationAction-label': {
            fontWeight: 700
          }
        }}
      />
      <BottomNavigationAction
        label="History"
        icon={<HistoryRoundedIcon sx={{ fontSize: 22 }} />}
        sx={{
          minWidth: 0,
          flex: 1,
          color: '#6b7280',
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.76rem',
            mt: 0.2
          },
          '&.Mui-selected': {
            color: '#2f80ed'
          },
          '&.Mui-selected .MuiBottomNavigationAction-label': {
            fontWeight: 700
          }
        }}
      />
      <BottomNavigationAction
        label="Profile"
        icon={<AccountCircleOutlinedIcon sx={{ fontSize: 22 }} />}
        sx={{
          minWidth: 0,
          flex: 1,
          color: '#6b7280',
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.76rem',
            mt: 0.2
          },
          '&.Mui-selected': {
            color: '#2f80ed'
          },
          '&.Mui-selected .MuiBottomNavigationAction-label': {
            fontWeight: 700
          }
        }}
      />
    </BottomNavigation>
  );
};

export default AppBottomTabs;
