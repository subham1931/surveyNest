import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputBase,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useHistory } from 'react-router-dom';
import MainTabNavbar from '../components/MainTabNavbar';
import AppBottomTabs from '../components/AppBottomTabs';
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

const normalizeCallStatus = (status: string): DialerHistoryLog['callStatus'] => {
  if (status === 'attended') {
    return 'attended';
  }
  if (status === 'not_picked' || status === 'rejected') {
    return 'not_picked';
  }
  if (status === 'unreachable' || status === 'not_connecting') {
    return 'unreachable';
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

type HistoryFilter = 'all' | DialerHistoryLog['callStatus'];

const toDateInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const HistoryPage: React.FC = () => {
  const history = useHistory();
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');
  const [activeProgramFilter, setActiveProgramFilter] = useState<'all' | string>('all');
  const [activeEventFilter, setActiveEventFilter] = useState<'all' | string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(toDateInputValue(new Date()));
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [programNameById, setProgramNameById] = useState<Record<string, string>>({});
  const [eventNameById, setEventNameById] = useState<Record<string, string>>({});
  const logs = useMemo(() => {
    const parsed = safeParse<RawDialerHistoryLog[]>(localStorage.getItem(DIALER_FEEDBACK_STORAGE_KEY), []);
    return parsed
      .map((item) => ({
        ...item,
        callStatus: normalizeCallStatus(item.callStatus)
      }))
      .sort((a, b) => b.savedAt - a.savedAt);
  }, []);
  const visibleLogs = useMemo(() => {
    return logs.filter((log) => {
      const statusMatch = activeFilter === 'all' || log.callStatus === activeFilter;
      const programMatch = activeProgramFilter === 'all' || log.programId === activeProgramFilter;
      const eventMatch = activeEventFilter === 'all' || log.eventId === activeEventFilter;
      const logDate = toDateInputValue(new Date(log.savedAt));
      const dateMatch = logDate === selectedDate;
      return statusMatch && programMatch && eventMatch && dateMatch;
    });
  }, [activeEventFilter, activeFilter, activeProgramFilter, selectedDate, logs]);
  const uniqueProgramFilters = useMemo(
    () =>
      Array.from(new Set(logs.map((log) => log.programId)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [logs]
  );
  const uniqueEventFilters = useMemo(
    () =>
      Array.from(
        new Set(
          logs
            .filter((log) => activeProgramFilter === 'all' || log.programId === activeProgramFilter)
            .map((log) => log.eventId)
        )
      )
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [activeProgramFilter, logs]
  );

  useEffect(() => {
    const loadProgramNames = async () => {
      const programs = await sqliteService.getPrograms();
      const entries = programs.map((program) => [program.id, program.name] as const);
      setProgramNameById(Object.fromEntries(entries));

      const groupsNested = await Promise.all(programs.map((program) => sqliteService.getGroups(program.id)));
      const groupEntries = groupsNested
        .flat()
        .map((group) => [group.id, group.name] as const);
      setEventNameById(Object.fromEntries(groupEntries));
    };
    void loadProgramNames();
  }, []);
  const searchedLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return visibleLogs;
    }
    return visibleLogs.filter((log) => {
      const statusText = statusLabelMap[log.callStatus].toLowerCase();
      const reason = log.unreachableReason?.toLowerCase() ?? '';
      const notes = log.feedback?.toLowerCase() ?? '';
      return (
        log.participantName.toLowerCase().includes(query) ||
        log.phone.toLowerCase().includes(query) ||
        statusText.includes(query) ||
        reason.includes(query) ||
        notes.includes(query)
      );
    });
  }, [searchQuery, visibleLogs]);

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <MainTabNavbar />
      <Container maxWidth="sm" sx={{ py: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}>
          <Typography variant="subtitle1" sx={{ color: '#6b7280', letterSpacing: '0.08em' }}>
            CALL HISTORY
          </Typography>
          <Stack direction="row" spacing={0.8} alignItems="center">
            <IconButton
              size="small"
              aria-label="Search call history"
              onClick={() => {
                setSearchVisible((prev) => !prev);
                if (searchVisible) {
                  setSearchQuery('');
                }
              }}
              sx={{ border: '1px solid #d8dee9', bgcolor: '#fff' }}
            >
              <SearchRoundedIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              aria-label="Filter call history"
              onClick={() => setFilterModalOpen(true)}
              sx={{ border: '1px solid #d8dee9', bgcolor: '#fff' }}
            >
              <FilterListRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
        <TextField
          fullWidth
          size="small"
          label="Select Date"
          type="date"
          value={selectedDate}
          onChange={(event) => setSelectedDate(event.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ mb: 1.2 }}
        />
        {searchVisible ? (
          <Box
            sx={{
              width: '100%',
              height: 42,
              borderRadius: 2,
              border: '1px solid #dce4ef',
              bgcolor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              px: 1.2,
              mb: 1.2
            }}
          >
            <SearchRoundedIcon sx={{ color: '#94a3b8', mr: 1 }} />
            <InputBase
              autoFocus
              placeholder="Search calls..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              sx={{ flexGrow: 1, fontSize: '0.95rem' }}
            />
            <IconButton size="small" onClick={() => setSearchQuery('')}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>
        ) : null}

        <Stack spacing={1.2}>
          {searchedLogs.map((log, index) => {
            const statusStyle = statusColorMap[log.callStatus];
            return (
              <Paper
                key={`${log.participantId}-${log.savedAt}-${index}`}
                elevation={0}
                sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.5, cursor: 'pointer' }}
                onClick={() => history.push(`/history/${log.participantId}/${log.savedAt}`)}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {log.participantName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {log.phone}
                    </Typography>
                  </Box>
                  <Chip
                    label={statusLabelMap[log.callStatus]}
                    size="small"
                    sx={{ bgcolor: statusStyle.bg, color: statusStyle.color, fontWeight: 700 }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.8, display: 'block' }}>
                  {new Date(log.savedAt).toLocaleString()} • Duration {Math.max(1, Math.round(log.durationSeconds / 60))}
                  m
                </Typography>
                {log.unreachableReason ? (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.4, display: 'block' }}>
                    Reason: {log.unreachableReason}
                  </Typography>
                ) : null}
                {log.feedback ? (
                  <Typography variant="body2" sx={{ mt: 0.8 }}>
                    {log.feedback}
                  </Typography>
                ) : null}
              </Paper>
            );
          })}
          {searchedLogs.length === 0 ? (
            <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 2 }}>
              <Typography color="text.secondary">
                {searchQuery ? 'No matching call records found.' : 'No recent call history yet.'}
              </Typography>
            </Paper>
          ) : null}
        </Stack>
      </Container>

      <Dialog open={filterModalOpen} onClose={() => setFilterModalOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ pb: 1 }}>Filter History</DialogTitle>
        <DialogContent sx={{ pt: '14px !important' }}>
          <Stack spacing={1.4}>
            <FormControl fullWidth size="small">
              <InputLabel id="history-status-filter-label">Status</InputLabel>
              <Select
                labelId="history-status-filter-label"
                label="Status"
                value={activeFilter}
                onChange={(event) => setActiveFilter(String(event.target.value) as HistoryFilter)}
              >
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="attended">Attended</MenuItem>
                <MenuItem value="not_picked">Not Picked</MenuItem>
                <MenuItem value="unreachable">Unreachable</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel id="history-program-filter-label">Program</InputLabel>
              <Select
                labelId="history-program-filter-label"
                label="Program"
                value={activeProgramFilter}
                onChange={(event) => {
                  setActiveProgramFilter(String(event.target.value));
                  setActiveEventFilter('all');
                }}
              >
                <MenuItem value="all">All Programs</MenuItem>
                {uniqueProgramFilters.map((programId) => (
                  <MenuItem key={programId} value={programId}>
                    {programNameById[programId] ?? programId}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel id="history-event-filter-label">Event</InputLabel>
              <Select
                labelId="history-event-filter-label"
                label="Event"
                value={activeEventFilter}
                disabled={activeProgramFilter === 'all'}
                onChange={(event) => setActiveEventFilter(String(event.target.value))}
              >
                <MenuItem value="all">All Events</MenuItem>
                {uniqueEventFilters.map((eventId) => (
                  <MenuItem key={eventId} value={eventId}>
                    {eventNameById[eventId] ?? eventId}
                  </MenuItem>
                ))}
              </Select>
              {activeProgramFilter === 'all' ? (
                <FormHelperText>Select a program first</FormHelperText>
              ) : null}
            </FormControl>
            <Divider />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setActiveFilter('all');
              setActiveProgramFilter('all');
              setActiveEventFilter('all');
            }}
          >
            Reset
          </Button>
          <Button variant="contained" onClick={() => setFilterModalOpen(false)}>
            Apply
          </Button>
        </DialogActions>
      </Dialog>

      <AppBottomTabs activeTab="history" />
    </Box>
  );
};

export default HistoryPage;
