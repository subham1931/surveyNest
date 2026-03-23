import { useEffect, useMemo } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Container,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import WcOutlinedIcon from '@mui/icons-material/WcOutlined';
import NotesOutlinedIcon from '@mui/icons-material/NotesOutlined';
import { useHistory, useParams } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';

interface RouteParams {
  programId: string;
  groupId: string;
  participantId: string;
}

const ParticipantDetailsPage: React.FC = () => {
  const history = useHistory();
  const { programId, groupId, participantId } = useParams<RouteParams>();
  const { participants, selectGroup } = useSurveyStore();

  useEffect(() => {
    const loadParticipantData = async () => {
      await selectGroup(groupId);
    };
    void loadParticipantData();
  }, [groupId, selectGroup]);

  const participant = useMemo(
    () => participants.find((item) => item.id === participantId),
    [participantId, participants]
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
          <IconButton onClick={() => history.push(`/program/${programId}/group/${groupId}`)}>
            <ArrowBackIosNewRoundedIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1, color: '#111827' }}>
            Participant Details
          </Typography>
          <IconButton>
            <MoreVertIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 2 }}>
        <Paper elevation={0} sx={{ p: 2.2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
          <Stack alignItems="center" spacing={1.2}>
            <Avatar sx={{ width: 74, height: 74, bgcolor: '#e8f1ff', color: '#2f80ed' }}>
              <PersonRoundedIcon sx={{ fontSize: 38 }} />
            </Avatar>
            <Typography variant="h6" fontWeight={700}>
              {participant?.name ?? 'Participant'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Participant Profile
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ mt: 1.5, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
          <List disablePadding>
            <ListItem>
              <PhoneOutlinedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText
                primary="Phone Number"
                secondary={participant?.phone ?? '-'}
              />
            </ListItem>
            <Divider />
            <ListItem>
              <CakeOutlinedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText
                primary="Age"
                secondary={`${participant?.age ?? 0} years`}
              />
            </ListItem>
            <Divider />
            <ListItem>
              <WcOutlinedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText
                primary="Gender"
                secondary={participant?.gender ?? 'N/A'}
              />
            </ListItem>
            <Divider />
            <ListItem>
              <NotesOutlinedIcon sx={{ mr: 1.5, color: '#6b7280' }} />
              <ListItemText
                primary="Notes"
                secondary={participant?.notes?.trim() ? participant.notes : 'No notes added'}
              />
            </ListItem>
          </List>
        </Paper>

        <Paper elevation={0} sx={{ mt: 1.5, p: 1.8, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Participant ID
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {participant?.id ?? 'N/A'}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.6, display: 'block' }}>
            This profile contains personal details for field verification.
          </Typography>
        </Paper>
      </Container>

    </Box>
  );
};

export default ParticipantDetailsPage;
