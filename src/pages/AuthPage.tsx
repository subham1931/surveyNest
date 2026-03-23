import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import DeveloperBoardOutlinedIcon from '@mui/icons-material/DeveloperBoardOutlined';
import { useSurveyStore } from '../store/useSurveyStore';
import './AuthPage.css';

const AuthPage: React.FC = () => {
  const { login, loading, error } = useSurveyStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);

  const handleLogin = async () => {
    await login(email, password);
  };

  return (
    <Box className="auth-root">
      <Box className="auth-logo-wrap">
        <DeveloperBoardOutlinedIcon fontSize="large" />
      </Box>
      <Typography className="auth-title">FieldPulse</Typography>
      <Typography className="auth-subtitle">Sign in to manage your field operations</Typography>
      <Card className="auth-card">
        <CardContent>
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <TextField
              label="Email Address"
              type="email"
              value={email}
              autoComplete="email"
              placeholder="name@company.com"
              onChange={(event) => setEmail(event.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailOutlinedIcon color="action" />
                  </InputAdornment>
                )
              }}
            />
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" color="text.secondary">
                Password
              </Typography>
              <Link component="button" underline="none" fontWeight={600}>
                Forgot password?
              </Link>
            </Stack>
            <TextField
              type="password"
              value={password}
              autoComplete="current-password"
              placeholder="At least 6 characters"
              onChange={(event) => setPassword(event.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <VisibilityOutlinedIcon color="disabled" />
                  </InputAdornment>
                )
              }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={keepLoggedIn}
                  onChange={(event) => setKeepLoggedIn(event.target.checked)}
                />
              }
              label="Keep me logged in"
            />
            <Button variant="contained" onClick={handleLogin} disabled={loading}>
              {loading ? <CircularProgress size={18} color="inherit" /> : 'Log In'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
      <Box className="auth-footer-links">
        <Typography variant="body2" color="text.secondary">
          © 2026 SurveyNest Inc. All rights reserved.
        </Typography>
        <p>Terms of Service • Privacy Policy</p>
      </Box>
    </Box>
  );
};

export default AuthPage;
