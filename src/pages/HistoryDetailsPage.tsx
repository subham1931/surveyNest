import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Chip,
  Container,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import { useHistory, useParams } from 'react-router-dom';
import { sqliteService } from '../services/sqliteService';

const DIALER_FEEDBACK_STORAGE_KEY = 'surveynest_dialer_feedback_logs';

interface DialerHistoryLog {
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

interface RawDialerHistoryLog extends Omit<DialerHistoryLog, 'callStatus'> {
  callStatus: string;
}

interface RouteParams {
  participantId: string;
  savedAt: string;
}

const normalizeCallStatus = (status: string): DialerHistoryLog['callStatus'] => {
  if (status === 'attended') {
    return 'attended';
  }
  if (status === 'not_picked' || status === 'rejected') {
    return 'not_picked';
  }
  return 'unreachable';
};

const safeParse = <T,>(value: string | null, fallback: T): T => {
  if (!value) {
    return fallback;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const statusLabelMap: Record<DialerHistoryLog['callStatus'], string> = {
  attended: 'Attended',
  not_picked: 'Not Picked',
  unreachable: 'Unreachable'
};

const statusColorMap: Record<DialerHistoryLog['callStatus'], { bg: string; color: string }> = {
  attended: { bg: '#e8f7ee', color: '#0f8a56' },
  not_picked: { bg: '#fff4e5', color: '#a16207' },
  unreachable: { bg: '#fbeaea', color: '#b42318' }
};

const HistoryDetailsPage: React.FC = () => {
  const history = useHistory();
  const { participantId, savedAt } = useParams<RouteParams>();
  const [programNameById, setProgramNameById] = useState<Record<string, string>>({});
  const [eventNameById, setEventNameById] = useState<Record<string, string>>({});

  const selectedLog = useMemo(() => {
    const parsed = safeParse<RawDialerHistoryLog[]>(localStorage.getItem(DIALER_FEEDBACK_STORAGE_KEY), []);
    return parsed
      .map((item) => ({
        ...item,
        callStatus: normalizeCallStatus(item.callStatus)
      }))
      .find((item) => item.participantId === participantId && String(item.savedAt) === savedAt);
  }, [participantId, savedAt]);

  useEffect(() => {
    const loadNames = async () => {
      const programs = await sqliteService.getPrograms();
      const programEntries = programs.map((program) => [program.id, program.name] as const);
      setProgramNameById(Object.fromEntries(programEntries));
      const groupsNested = await Promise.all(programs.map((program) => sqliteService.getGroups(program.id)));
      const groupEntries = groupsNested
        .flat()
        .map((group) => [group.id, group.name] as const);
      setEventNameById(Object.fromEntries(groupEntries));
    };
    void loadNames();
  }, []);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 74, gap: 1 }}>
          <IconButton onClick={() => history.push('/history')}>
            <ArrowBackIosNewRoundedIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#111827' }}>
            Call History Details
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 2 }}>
        {!selectedLog ? (
          <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 2 }}>
            <Typography color="text.secondary">History record not found.</Typography>
          </Paper>
        ) : (
          <Stack spacing={1.2}>
            <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.6 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {selectedLog.participantName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedLog.phone}
                  </Typography>
                </Box>
                <Chip
                  label={statusLabelMap[selectedLog.callStatus]}
                  size="small"
                  sx={{
                    bgcolor: statusColorMap[selectedLog.callStatus].bg,
                    color: statusColorMap[selectedLog.callStatus].color,
                    fontWeight: 700
                  }}
                />
              </Stack>
            </Paper>
            <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.6 }}>
              <Stack spacing={0.9}>
                <Typography variant="body2" color="text.secondary">
                  Saved at: {new Date(selectedLog.savedAt).toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Duration: {Math.max(1, Math.round(selectedLog.durationSeconds / 60))}m
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Program: {programNameById[selectedLog.programId] ?? selectedLog.programId}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Event: {eventNameById[selectedLog.eventId] ?? selectedLog.eventId}
                </Typography>
                {selectedLog.unreachableReason ? (
                  <Typography variant="body2" color="text.secondary">
                    Unreachable Reason: {selectedLog.unreachableReason}
                  </Typography>
                ) : null}
              </Stack>
            </Paper>
            {selectedLog.feedback ? (
              <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.6 }}>
                <Typography variant="caption" color="text.secondary">
                  Notes
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.6 }}>
                  {selectedLog.feedback}
                </Typography>
              </Paper>
            ) : null}
          </Stack>
        )}
      </Container>
    </Box>
  );
};

export default HistoryDetailsPage;
