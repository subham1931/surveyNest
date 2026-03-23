import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import { useHistory } from 'react-router-dom';
import type { Participant } from '../models/types';
import { sqliteService } from '../services/sqliteService';
import AppBottomTabs from '../components/AppBottomTabs';
import { useSurveyStore } from '../store/useSurveyStore';

interface ContactMeta {
  participant: Participant;
  programId: string | null;
  groupName: string;
}

const ParticipantsPage: React.FC = () => {
  const history = useHistory();
  const { error } = useSurveyStore();
  const [contacts, setContacts] = useState<ContactMeta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadContacts = async () => {
      setLoading(true);
      const [programs, participants] = await Promise.all([
        sqliteService.getPrograms(),
        sqliteService.getAllParticipants()
      ]);

      const groupEntries = await Promise.all(
        programs.map(async (program) => {
          const groups = await sqliteService.getGroups(program.id);
          return groups.map((group) => [group.id, { name: group.name, programId: program.id }] as const);
        })
      );

      const groupMap = new Map(groupEntries.flat());
      const mappedContacts = participants.map((participant) => {
        const groupMeta = groupMap.get(participant.groupId);
        return {
          participant,
          programId: groupMeta?.programId ?? null,
          groupName: groupMeta?.name ?? 'Unknown Group'
        };
      });
      setContacts(mappedContacts);
      setLoading(false);
    };

    void loadContacts();
  }, []);

  const emptyState = useMemo(() => !loading && contacts.length === 0, [contacts.length, loading]);

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 60 }}>
          <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1, color: '#111827' }}>
            Participants
          </Typography>
          <IconButton>
            <SearchRoundedIcon />
          </IconButton>
          <IconButton>
            <MoreVertIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 2.5 }}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        {loading ? <Typography color="text.secondary">Loading contacts...</Typography> : null}

        <Stack spacing={1.5}>
          {contacts.map(({ participant, groupName, programId }) => (
            <Paper
              key={participant.id}
              elevation={0}
              sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.5 }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Avatar sx={{ width: 52, height: 52, bgcolor: '#e9eff8', color: '#52749a' }}>
                  <PersonRoundedIcon />
                </Avatar>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="subtitle1" fontWeight={700} noWrap>
                    {participant.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {participant.phone}  •  {participant.gender}, {participant.age} yrs
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {groupName}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.5}>
                  <IconButton size="small" aria-label="Call participant">
                    <PhoneOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label="Edit participant"
                    onClick={() => {
                      if (!programId) {
                        return;
                      }
                      history.push(
                        `/program/${programId}/group/${participant.groupId}/participant/${participant.id}/edit`
                      );
                    }}
                  >
                    <EditRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>

        {emptyState ? (
          <Paper elevation={0} sx={{ p: 3, border: '1px solid #e7e9ef', borderRadius: 1.2, mt: 1 }}>
            <Typography color="text.secondary">
              No participants found yet. Add participants from a program event.
            </Typography>
            <Button sx={{ mt: 1 }} onClick={() => history.push('/')}>
              Go to Programs
            </Button>
          </Paper>
        ) : null}
      </Container>

      <AppBottomTabs activeTab="participants" />
    </Box>
  );
};

export default ParticipantsPage;
