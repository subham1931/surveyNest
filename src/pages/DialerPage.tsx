import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { useHistory } from 'react-router-dom';
import type { Group, Program } from '../models/types';
import { sqliteService } from '../services/sqliteService';
import AppBottomTabs from '../components/AppBottomTabs';
import MainTabNavbar from '../components/MainTabNavbar';

const DialerPage: React.FC = () => {
  const history = useHistory();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [events, setEvents] = useState<Group[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadPrograms = async () => {
      const list = await sqliteService.getPrograms();
      setPrograms(list);
    };
    void loadPrograms();
  }, []);

  useEffect(() => {
    const loadEvents = async () => {
      if (!selectedProgramId) {
        setEvents([]);
        setSelectedEventId('');
        return;
      }
      const list = await sqliteService.getGroups(selectedProgramId);
      setEvents(list);
      setSelectedEventId('');
    };
    void loadEvents();
  }, [selectedProgramId]);

  const openEventParticipants = () => {
    if (!selectedProgramId || !selectedEventId) {
      setErrorMessage('Please select both program and event.');
      return;
    }
    setErrorMessage(null);
    history.push(`/dialer/program/${selectedProgramId}/event/${selectedEventId}`);
  };

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <MainTabNavbar />

      <Container maxWidth="sm" sx={{ py: 2.5 }}>
        <Paper
          elevation={0}
          sx={{
            border: '1px solid #e7e9ef',
            borderRadius: 2,
            p: 2,
            background: 'linear-gradient(180deg, #ffffff 0%, #f9fbff 100%)'
          }}
        >
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#111827' }}>
                Start Dialer Session
              </Typography>
              <Typography variant="body2" sx={{ color: '#6b7280' }}>
                Select program and event to open participants.
              </Typography>
            </Box>
            {errorMessage ? <Alert severity="warning">{errorMessage}</Alert> : null}
            <FormControl fullWidth>
              <InputLabel id="dialer-program-label">Program</InputLabel>
              <Select
                labelId="dialer-program-label"
                label="Program"
                value={selectedProgramId}
                onChange={(event) => setSelectedProgramId(String(event.target.value))}
              >
                {programs.map((program) => (
                  <MenuItem key={program.id} value={program.id}>
                    {program.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth disabled={!selectedProgramId}>
              <InputLabel id="dialer-event-label">Event</InputLabel>
              <Select
                labelId="dialer-event-label"
                label="Event"
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(String(event.target.value))}
              >
                {events.map((eventItem) => (
                  <MenuItem key={eventItem.id} value={eventItem.id}>
                    {eventItem.name}
                  </MenuItem>
                ))}
              </Select>
              {!selectedProgramId ? <FormHelperText>Select program first</FormHelperText> : null}
            </FormControl>
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowForwardRoundedIcon />}
              disabled={!selectedProgramId || !selectedEventId}
              onClick={openEventParticipants}
              sx={{ mt: 0.4, borderRadius: 1.4, py: 1.1 }}
            >
              Show Participants
            </Button>
          </Stack>
        </Paper>
      </Container>

      <AppBottomTabs activeTab="dialer" />
    </Box>
  );
};

export default DialerPage;
