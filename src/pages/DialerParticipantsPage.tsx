import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import { useHistory, useParams } from 'react-router-dom';
import type { Group, Participant, ParticipantFormInput } from '../models/types';
import { sqliteService } from '../services/sqliteService';

const DIALER_FEEDBACK_STORAGE_KEY = 'surveynest_dialer_feedback_logs';

interface DialerFeedbackLog {
  participantId: string;
  participantName: string;
  phone: string;
  programId: string;
  eventId: string;
  callStatus: 'attended' | 'not_picked' | 'unreachable';
  unreachableReason?: string;
  startedAt: number;
  savedAt: number;
  durationSeconds: number;
  feedback: string;
}

interface RouteParams {
  programId: string;
  eventId: string;
}

type CallStatus = 'attended' | 'not_picked' | 'unreachable';

const DialerParticipantsPage: React.FC = () => {
  const history = useHistory();
  const { programId, eventId } = useParams<RouteParams>();
  const [eventName, setEventName] = useState('Event');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [activeParticipant, setActiveParticipant] = useState<Participant | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus | ''>('');
  const [feedbackText, setFeedbackText] = useState('');
  const [modalNotice, setModalNotice] = useState<string | null>(null);
  const [modalValidationError, setModalValidationError] = useState<string | null>(null);
  const [unreachableReason, setUnreachableReason] = useState('');
  const [unreachableOtherReason, setUnreachableOtherReason] = useState('');

  const createFallbackParticipants = async (name: string) => {
    const fallback: ParticipantFormInput[] = [
      {
        name: `${name} Participant 1`,
        age: 30,
        gender: 'Female',
        phone: '9000090011',
        notes: 'Auto-generated from dialer flow'
      },
      {
        name: `${name} Participant 2`,
        age: 35,
        gender: 'Male',
        phone: '9000090012',
        notes: 'Auto-generated from dialer flow'
      }
    ];
    for (const item of fallback) {
      await sqliteService.addParticipant(eventId, item);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      const groups: Group[] = await sqliteService.getGroups(programId);
      const selectedEvent = groups.find((group) => group.id === eventId);
      const resolvedName = selectedEvent?.name ?? 'Event';
      setEventName(resolvedName);

      let list = await sqliteService.getParticipants(eventId);
      if (list.length === 0) {
        await createFallbackParticipants(resolvedName);
        list = await sqliteService.getParticipants(eventId);
      }
      setParticipants(list);
    };
    void loadData();
  }, [eventId, programId]);

  const startCallSession = (participant: Participant) => {
    const now = Date.now();
    setErrorMessage(null);
    setActiveParticipant(participant);
    setSessionStartedAt(now);
    setCallStatus('');
    setFeedbackText('');
    setModalValidationError(null);
    setUnreachableReason('');
    setUnreachableOtherReason('');
    setModalNotice('Number copied. Choose call status.');
    setFeedbackModalOpen(true);

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(participant.phone).catch(() => {
        setModalNotice('Could not auto-copy number. You can copy it from this modal.');
      });
    } else {
      setModalNotice('Copy is not supported on this device. Use the number shown in the modal.');
    }

    window.location.href = `tel:${participant.phone}`;
  };

  const resetModalState = () => {
    setFeedbackModalOpen(false);
    setActiveParticipant(null);
    setSessionStartedAt(null);
    setCallStatus('');
    setFeedbackText('');
    setModalValidationError(null);
    setUnreachableReason('');
    setUnreachableOtherReason('');
    setModalNotice(null);
  };

  const persistCallResult = (status: CallStatus, notes: string, reason?: string) => {
    if (!activeParticipant || !sessionStartedAt) {
      resetModalState();
      return;
    }
    const savedAt = Date.now();
    const durationSeconds = Math.max(0, Math.round((savedAt - sessionStartedAt) / 1000));
    const raw = localStorage.getItem(DIALER_FEEDBACK_STORAGE_KEY);
    const currentLogs: DialerFeedbackLog[] = raw ? (JSON.parse(raw) as DialerFeedbackLog[]) : [];
    const entry: DialerFeedbackLog = {
      participantId: activeParticipant.id,
      participantName: activeParticipant.name,
      phone: activeParticipant.phone,
      programId,
      eventId,
      callStatus: status,
      unreachableReason: reason,
      startedAt: sessionStartedAt,
      savedAt,
      durationSeconds,
      feedback: notes.trim()
    };
    localStorage.setItem(DIALER_FEEDBACK_STORAGE_KEY, JSON.stringify([entry, ...currentLogs]));
  };

  const saveCallFeedback = () => {
    persistCallResult('attended', feedbackText);
    resetModalState();
    setErrorMessage('Attended call feedback saved.');
  };

  const saveUnreachableStatus = () => {
    if (!unreachableReason) {
      setModalValidationError('Please select a reason for unreachable.');
      return;
    }
    if (unreachableReason === 'other' && !unreachableOtherReason.trim()) {
      setModalValidationError('Please enter the other reason.');
      return;
    }
    setModalValidationError(null);
    const reasonLabelMap: Record<string, string> = {
      wrong_number: 'Wrong Number',
      out_of_network_area: 'Out of Network Area',
      rejected: 'Rejected',
      number_not_exists: 'Number Not Exists'
    };
    const finalReason =
      unreachableReason === 'other'
        ? unreachableOtherReason.trim()
        : (reasonLabelMap[unreachableReason] ?? unreachableReason);
    persistCallResult('unreachable', feedbackText, finalReason);
    resetModalState();
    setErrorMessage('Saved as unreachable.');
  };

  const saveNotPickedStatus = () => {
    persistCallResult('not_picked', '');
    resetModalState();
    setErrorMessage('Call marked as not picked.');
  };

  const retryCall = () => {
    if (!activeParticipant) {
      return;
    }
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(activeParticipant.phone).catch(() => {
        setModalNotice('Could not auto-copy number. You can copy it from this modal.');
      });
    }
    setModalNotice('Retrying call now.');
    window.location.href = `tel:${activeParticipant.phone}`;
  };

  const selectCallStatus = (status: CallStatus) => {
    setCallStatus(status);
    setModalValidationError(null);
    if (status === 'attended') {
      setModalNotice('Call attended. Add optional notes and save.');
      return;
    }
    if (status === 'not_picked') {
      setModalNotice('Call not picked. Save this status to complete.');
      return;
    }
    setModalNotice('Call unreachable. You can retry call or save this status.');
  };

  const totalParticipantsLabel = useMemo(
    () => `${participants.length} total participants`,
    [participants.length]
  );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 60, gap: 1 }}>
          <IconButton onClick={() => history.push('/dialer')}>
            <ArrowBackIosNewRoundedIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant="h6"
              sx={{
                color: '#111827',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {eventName}
            </Typography>
            <Typography variant="caption" sx={{ color: '#6b7280' }}>
              Dialer Participants
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 2 }}>
        {errorMessage ? <Alert severity="success">{errorMessage}</Alert> : null}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}>
          <Typography variant="subtitle1" sx={{ color: '#6b7280', letterSpacing: '0.08em' }}>
            PARTICIPANTS
          </Typography>
          <Chip label={totalParticipantsLabel} size="small" sx={{ bgcolor: '#e8f1ff', color: '#2f80ed' }} />
        </Stack>

        <Stack spacing={1.2}>
          {participants.map((participant) => (
            <Paper
              key={participant.id}
              elevation={0}
              sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.5 }}
            >
              <Stack direction="row" spacing={1.2} alignItems="center">
                <Avatar sx={{ width: 44, height: 44, bgcolor: '#ecf1f8', color: '#5f7ea8' }}>
                  <PersonRoundedIcon />
                </Avatar>
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    {participant.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {participant.age} yrs • {participant.gender}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {participant.phone}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  aria-label={`Call ${participant.name}`}
                  onClick={() => startCallSession(participant)}
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: '#e8f7ee',
                    color: '#0f8a56',
                    border: '1px solid #bfe8cf',
                    '&:hover': {
                      bgcolor: '#d8f2e3'
                    }
                  }}
                >
                  <PhoneOutlinedIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Container>

      <Dialog open={feedbackModalOpen} onClose={resetModalState} fullWidth maxWidth="xs">
        <DialogTitle sx={{ pb: 1 }}>Call Feedback</DialogTitle>
        <DialogContent sx={{ pt: 0.5 }}>
          <Stack spacing={1.2}>
            {modalNotice ? <Alert severity="success">{modalNotice}</Alert> : null}
            <Paper elevation={0} sx={{ p: 1.2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
              <Typography variant="caption" color="text.secondary">
                Calling Number
              </Typography>
              <Typography variant="body1" fontWeight={700}>
                {activeParticipant?.phone ?? '-'}
              </Typography>
            </Paper>

            <FormControl fullWidth>
              <InputLabel id="dialer-call-status-label">Call Status</InputLabel>
              <Select
                labelId="dialer-call-status-label"
                label="Call Status"
                value={callStatus}
                onChange={(event) => selectCallStatus(String(event.target.value) as CallStatus)}
              >
                <MenuItem value="attended">Attended</MenuItem>
                <MenuItem value="not_picked">Not Picked</MenuItem>
                <MenuItem value="unreachable">Unreachable</MenuItem>
              </Select>
            </FormControl>

            {callStatus === 'attended' ? (
              <TextField
                label="Notes (optional)"
                multiline
                minRows={3}
                value={feedbackText}
                onChange={(event) => setFeedbackText(event.target.value)}
                placeholder="Write call notes, issues, or participant response..."
                fullWidth
              />
            ) : null}

            {callStatus === 'unreachable' ? (
              <Stack spacing={1}>
                <FormControl fullWidth>
                  <InputLabel id="dialer-unreachable-reason-label">Reason</InputLabel>
                  <Select
                    labelId="dialer-unreachable-reason-label"
                    label="Reason"
                    value={unreachableReason}
                    onChange={(event) => setUnreachableReason(String(event.target.value))}
                  >
                    <MenuItem value="wrong_number">Wrong Number</MenuItem>
                    <MenuItem value="out_of_network_area">Out of Network Area</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                    <MenuItem value="number_not_exists">Number Not Exists</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
                {unreachableReason === 'other' ? (
                  <TextField
                    label="Other Reason"
                    value={unreachableOtherReason}
                    onChange={(event) => setUnreachableOtherReason(event.target.value)}
                    fullWidth
                  />
                ) : null}
              </Stack>
            ) : null}
            {callStatus === 'not_picked' ? (
              <Stack spacing={1}>
                <Alert severity="info">Call was not picked. You can save this status now.</Alert>
                <Button variant="outlined" onClick={retryCall}>
                  Recall
                </Button>
              </Stack>
            ) : null}
            {modalValidationError ? <Alert severity="error">{modalValidationError}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={resetModalState}>
            Close
          </Button>
          {callStatus === 'attended' ? (
            <Button variant="contained" onClick={saveCallFeedback}>
              Save Feedback
            </Button>
          ) : null}
          {callStatus === 'unreachable' ? (
            <Button variant="contained" onClick={saveUnreachableStatus}>
              Save Status
            </Button>
          ) : null}
          {callStatus === 'not_picked' ? (
            <Button variant="contained" onClick={saveNotPickedStatus}>
              Save Status
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DialerParticipantsPage;
