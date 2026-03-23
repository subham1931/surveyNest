import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Button,
  Container,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useHistory, useParams } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';
import type { SurveyResponse } from '../models/types';

interface RouteParams {
  programId: string;
  groupId: string;
  participantId: string;
}

const SurveyResponseDetailsPage: React.FC = () => {
  const history = useHistory();
  const { programId, groupId, participantId } = useParams<RouteParams>();
  const { participants, selectGroup, getParticipantSurveyResponses } = useSurveyStore();
  const [responses, setResponses] = useState<SurveyResponse[]>([]);

  useEffect(() => {
    const load = async () => {
      await selectGroup(groupId);
      const list = await getParticipantSurveyResponses(participantId);
      setResponses(list);
    };
    void load();
  }, [getParticipantSurveyResponses, groupId, participantId, selectGroup]);

  const participant = useMemo(
    () => participants.find((item) => item.id === participantId),
    [participantId, participants]
  );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" color="transparent" elevation={0}>
        <Toolbar sx={{ borderBottom: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() =>
              history.push(`/program/${programId}/group/${groupId}/participant/${participantId}/details`)
            }
          >
            Back
          </Button>
          <Typography variant="h6">{participant?.name ?? 'Participant'} Survey Details</Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        <Paper elevation={0} sx={{ border: '1px solid #e7e9ef', borderRadius: 1.2, p: 1.6 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.2 }}>
            Survey Response Details
          </Typography>
          {responses.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No survey responses available yet.
            </Typography>
          ) : (
            <Stack spacing={1.2}>
              {responses.map((item) => (
                <Paper
                  key={item.id}
                  elevation={0}
                  sx={{ p: 1.2, border: '1px solid #edf0f5', borderRadius: 1 }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {item.question}
                  </Typography>
                  <Typography variant="body2">{item.answer}</Typography>
                </Paper>
              ))}
            </Stack>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default SurveyResponseDetailsPage;
