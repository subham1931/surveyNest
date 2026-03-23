import { useEffect, useMemo, useState } from 'react';
import { Redirect, Route, Switch, BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import DashboardPage from './pages/DashboardPage';
import ProgramPage from './pages/ProgramPage';
import GroupPage from './pages/GroupPage';
import ParticipantFormPage from './pages/ParticipantFormPage';
import SurveyFormPage from './pages/SurveyFormPage';
import { useSurveyStore } from './store/useSurveyStore';
import SplashScreen from './components/SplashScreen';
import AuthPage from './pages/AuthPage';
import ParticipantsPage from './pages/ParticipantsPage';
import ReportsPage from './pages/ReportsPage';
import ProfilePage from './pages/ProfilePage';
import ParticipantDetailsPage from './pages/ParticipantDetailsPage';
import SurveyResponseDetailsPage from './pages/SurveyResponseDetailsPage';
import DialerPage from './pages/DialerPage';
import DialerParticipantsPage from './pages/DialerParticipantsPage';
import HistoryPage from './pages/HistoryPage';
import HistoryDetailsPage from './pages/HistoryDetailsPage';
import './styles.css';

const MIN_SPLASH_SCREEN_MS = 1400;
const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#2f80ed'
    },
    background: {
      default: '#f3f5f9',
      paper: '#ffffff'
    }
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    fontSize: 14,
    h4: {
      fontSize: '1.7rem',
      fontWeight: 700,
      lineHeight: 1.2
    },
    h5: {
      fontSize: '1.35rem',
      fontWeight: 700,
      lineHeight: 1.25
    },
    h6: {
      fontSize: '1.05rem',
      fontWeight: 700,
      lineHeight: 1.3
    },
    subtitle1: {
      fontSize: '0.9rem',
      lineHeight: 1.35
    },
    body1: {
      fontSize: '0.92rem',
      lineHeight: 1.45
    },
    body2: {
      fontSize: '0.84rem',
      lineHeight: 1.4
    },
    button: {
      textTransform: 'none',
      fontWeight: 600
    }
  },
  shape: {
    borderRadius: 14
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          paddingTop: 'var(--ion-safe-area-top, env(safe-area-inset-top, 0px))'
        }
      }
    }
  }
});

const App: React.FC = () => {
  const { initialized, initApp, error, isAuthenticated } = useSurveyStore();
  const [splashDelayComplete, setSplashDelayComplete] = useState(false);

  useEffect(() => {
    const setup = async () => {
      if (!initialized) {
        await initApp();
      }
    };
    void setup();
  }, [initApp, initialized]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSplashDelayComplete(true);
    }, MIN_SPLASH_SCREEN_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  const showSplashScreen = useMemo(() => {
    if (!splashDelayComplete) {
      return true;
    }
    return !initialized && !error;
  }, [error, initialized, splashDelayComplete]);

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      {showSplashScreen ? (
        <SplashScreen />
      ) : (
        <BrowserRouter>
          <Switch>
            {!isAuthenticated ? (
              <>
                <Route exact path="/auth" component={AuthPage} />
                <Redirect to="/auth" />
              </>
            ) : (
              <>
                <Route exact path="/" component={DashboardPage} />
                <Route exact path="/participants" component={ParticipantsPage} />
                <Route exact path="/reports" component={ReportsPage} />
                <Route exact path="/dialer" component={DialerPage} />
                <Route exact path="/history" component={HistoryPage} />
                <Route
                  exact
                  path="/history/:participantId/:savedAt"
                  component={HistoryDetailsPage}
                />
                <Route
                  exact
                  path="/dialer/program/:programId/event/:eventId"
                  component={DialerParticipantsPage}
                />
                <Route exact path="/profile" component={ProfilePage} />
                <Route exact path="/program/:programId" component={ProgramPage} />
                <Route
                  exact
                  path="/program/:programId/group/:groupId"
                  component={GroupPage}
                />
                <Route
                  exact
                  path="/program/:programId/group/:groupId/participant/new"
                  component={ParticipantFormPage}
                />
                <Route
                  exact
                  path="/program/:programId/group/:groupId/participant/:participantId/edit"
                  component={ParticipantFormPage}
                />
                <Route
                  exact
                  path="/program/:programId/group/:groupId/participant/:participantId/details"
                  component={ParticipantDetailsPage}
                />
                <Route
                  exact
                  path="/program/:programId/group/:groupId/participant/:participantId/survey-details"
                  component={SurveyResponseDetailsPage}
                />
                <Route
                  exact
                  path="/program/:programId/group/:groupId/participant/:participantId/survey"
                  component={SurveyFormPage}
                />
                <Redirect to="/" />
              </>
            )}
          </Switch>
        </BrowserRouter>
      )}
    </ThemeProvider>
  );
};

export default App;
