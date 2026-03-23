import { useEffect, useMemo, useRef } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Chip,
  Container,
  Fab,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useHistory, useParams } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';
import { sqliteService } from '../services/sqliteService';

interface RouteParams {
  programId: string;
  groupId: string;
}

const STATIC_PARTICIPANTS_BY_GROUP: Record<
  string,
  Array<{ name: string; age: number; gender: string; phone: string; notes: string }>
> = {
  KPT1: [
    { name: 'Alex Johnson', age: 28, gender: 'Non-binary', phone: '9000011111', notes: 'Lead trainer' },
    { name: 'Sarah Chen', age: 34, gender: 'Female', phone: '9000011112', notes: 'Logistics support' }
  ],
  KPT2: [
    { name: 'Marcus Miller', age: 42, gender: 'Male', phone: '9000011113', notes: 'Field coordinator' },
    { name: 'Jordan Vance', age: 31, gender: 'Other', phone: '9000011114', notes: 'Community liaison' }
  ],
  'Baseline 1': [
    { name: 'Nora Patel', age: 26, gender: 'Female', phone: '9000011115', notes: 'Baseline respondent' },
    { name: 'David Khan', age: 39, gender: 'Male', phone: '9000011116', notes: 'Baseline reviewer' }
  ]
};

const getFallbackParticipantsForGroup = (groupName: string) => [
  {
    name: `${groupName} Participant 1`,
    age: 30,
    gender: 'Female',
    phone: '9000090011',
    notes: 'Auto-generated sample participant'
  },
  {
    name: `${groupName} Participant 2`,
    age: 35,
    gender: 'Male',
    phone: '9000090012',
    notes: 'Auto-generated sample participant'
  }
];

const GroupPage: React.FC = () => {
  const { programId, groupId } = useParams<RouteParams>();
  const history = useHistory();
  const { groups, programs, participants, surveyResponses, error, selectGroup } = useSurveyStore();
  const seededGroupIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const loadParticipants = async () => {
      await selectGroup(groupId);
    };
    void loadParticipants();
  }, [groupId, selectGroup]);

  const group = useMemo(() => groups.find((item) => item.id === groupId), [groupId, groups]);
  const surveyCountByParticipant = useMemo(() => {
    const counts = new Map<string, number>();
    surveyResponses.forEach((response) => {
      counts.set(response.participantId, (counts.get(response.participantId) ?? 0) + 1);
    });
    return counts;
  }, [surveyResponses]);

  useEffect(() => {
    const seedStaticParticipants = async () => {
      if (!group) {
        return;
      }
      if (participants.length > 0) {
        return;
      }
      if (seededGroupIdsRef.current.has(group.id)) {
        return;
      }
      const templates =
        STATIC_PARTICIPANTS_BY_GROUP[group.name] ?? getFallbackParticipantsForGroup(group.name);
      if (!templates || templates.length === 0) {
        return;
      }
      seededGroupIdsRef.current.add(group.id);
      for (const participant of templates) {
        await sqliteService.addParticipant(group.id, participant);
      }
      await selectGroup(group.id);
    };
    void seedStaticParticipants();
  }, [group, participants.length, selectGroup]);

  const getStatusMeta = (participantId: string) => {
    const responses = surveyCountByParticipant.get(participantId) ?? 0;
    if (responses >= 2) {
      return { label: 'COMPLETED', background: '#dcfce7', color: '#16a34a' };
    }
    if (responses === 1) {
      return { label: 'IN PROGRESS', background: '#fef3c7', color: '#d97706' };
    }
    return { label: 'NOT STARTED', background: '#f1f5f9', color: '#64748b' };
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 60, gap: 1 }}>
          <IconButton onClick={() => history.push(`/program/${programId}`)}>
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
              {group?.name ?? 'Event'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#6b7280' }}>
              Managed by Operations Team
            </Typography>
          </Box>
          <IconButton>
            <MoreVertIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Container maxWidth="sm" sx={{ py: 2 }}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1" sx={{ color: '#93a0b2', letterSpacing: '0.08em' }}>
            PARTICIPANT DETAILS
          </Typography>
          <Chip
            label={`${participants.length} total participants`}
            size="small"
            sx={{ bgcolor: '#e0f2fe', color: '#0284c7', fontWeight: 600, fontSize: '0.75rem' }}
          />
        </Stack>
        <Stack spacing={1.8}>
          {participants.map((participant) => {
            const status = getStatusMeta(participant.id);
            return (
              <Paper
                key={participant.id}
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid #f1f5f9',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(148, 163, 184, 0.05)',
                  transition: 'all 0.15s ease-out',
                  bgcolor: '#ffffff',
                  '&:active': { transform: 'scale(0.975)', bgcolor: '#f8fafc' }
                }}
                onClick={() =>
                  history.push(
                    `/program/${programId}/group/${groupId}/participant/${participant.id}/details`
                  )
                }
              >
                <Box sx={{ p: 1.8, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      bgcolor: '#ecf1f8',
                      color: '#5f7ea8',
                      display: 'grid',
                      placeItems: 'center'
                    }}
                  >
                    <PersonRoundedIcon />
                  </Box>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ color: '#111827', fontWeight: 700 }}>
                      {participant.name}
                    </Typography>
                    <Chip
                      label={status.label}
                      size="small"
                      sx={{
                        mt: 0.8,
                        fontWeight: 700,
                        fontSize: '0.68rem',
                        bgcolor: status.background,
                        color: status.color,
                        borderRadius: 1.5,
                        px: 0.5
                      }}
                    />
                  </Box>
                </Box>
              </Paper>
            );
          })}
        </Stack>
        {participants.length === 0 ? (
          <Typography color="text.secondary">No participants yet. Tap + to add one.</Typography>
        ) : null}
      </Container>
      <Fab
        color="primary"
        sx={{
          position: 'fixed',
          right: 22,
          bottom: 24,
          width: 58,
          height: 58,
          background: 'linear-gradient(135deg, #2f80ed 0%, #00bfff 100%)',
          boxShadow: '0 6px 20px rgba(47, 128, 237, 0.35)',
          zIndex: 1000,
          '&:hover': {
            background: 'linear-gradient(135deg, #2563eb 0%, #00a0e9 100%)',
            boxShadow: '0 8px 24px rgba(47, 128, 237, 0.45)'
          }
        }}
        onClick={() => history.push(`/program/${programId}/group/${groupId}/participant/new`)}
      >
        <AddIcon sx={{ fontSize: 28 }} />
      </Fab>
    </Box>
  );
};

export default GroupPage;
