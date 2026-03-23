import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Button,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useHistory, useParams } from 'react-router-dom';
import type { ParticipantFormInput } from '../models/types';
import { useSurveyStore } from '../store/useSurveyStore';

interface RouteParams {
  programId: string;
  groupId: string;
  participantId?: string;
}

const defaultForm: ParticipantFormInput = {
  name: '',
  age: 0,
  gender: '',
  phone: '',
  notes: ''
};

const ParticipantFormPage: React.FC = () => {
  const history = useHistory();
  const { programId, groupId, participantId } = useParams<RouteParams>();
  const { participants, selectGroup, addParticipant, updateParticipant } = useSurveyStore();
  const [form, setForm] = useState<ParticipantFormInput>(defaultForm);

  useEffect(() => {
    const loadGroupParticipants = async () => {
      await selectGroup(groupId);
    };
    void loadGroupParticipants();
  }, [groupId, selectGroup]);

  const existingParticipant = useMemo(
    () => participants.find((item) => item.id === participantId),
    [participantId, participants]
  );

  useEffect(() => {
    if (!existingParticipant) {
      return;
    }
    setForm({
      name: existingParticipant.name,
      age: existingParticipant.age,
      gender: existingParticipant.gender,
      phone: existingParticipant.phone,
      notes: existingParticipant.notes ?? ''
    });
  }, [existingParticipant]);

  const isEditMode = Boolean(participantId);

  const saveParticipant = async () => {
    if (!form.name.trim() || !form.gender.trim() || !form.phone.trim()) {
      return;
    }
    const payload: ParticipantFormInput = {
      name: form.name.trim(),
      age: Number(form.age) || 0,
      gender: form.gender,
      phone: form.phone.trim(),
      notes: form.notes?.trim() ?? ''
    };

    if (isEditMode && participantId) {
      await updateParticipant(participantId, payload);
    } else {
      await addParticipant(payload);
    }
    history.replace(`/program/${programId}/group/${groupId}`);
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="transparent" elevation={0}>
        <Toolbar sx={{ borderBottom: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => history.push(`/program/${programId}/group/${groupId}`)}
          >
            Back
          </Button>
          <Typography variant="h6">{isEditMode ? 'Edit Participant' : 'Add Participant'}</Typography>
        </Toolbar>
      </AppBar>
      <Container maxWidth="sm" sx={{ py: 3 }}>
        <Stack spacing={2}>
          <TextField
            label="Name"
            value={form.name}
            placeholder="Enter participant name"
            onChange={(event) =>
              setForm((prev) => ({ ...prev, name: event.target.value }))
            }
          />
          <TextField
            label="Age"
            type="number"
            value={form.age}
            placeholder="Enter age"
            onChange={(event) =>
              setForm((prev) => ({ ...prev, age: Number(event.target.value || 0) }))
            }
          />
          <FormControl>
            <InputLabel id="gender-label">Gender</InputLabel>
            <Select
              labelId="gender-label"
              label="Gender"
              value={form.gender}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, gender: String(event.target.value) }))
              }
            >
              <MenuItem value="Male">Male</MenuItem>
              <MenuItem value="Female">Female</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Phone"
            type="tel"
            value={form.phone}
            placeholder="Phone number"
            onChange={(event) =>
              setForm((prev) => ({ ...prev, phone: event.target.value }))
            }
          />
          <TextField
            label="Notes"
            multiline
            minRows={3}
            value={form.notes}
            placeholder="Optional notes"
            onChange={(event) =>
              setForm((prev) => ({ ...prev, notes: event.target.value }))
            }
          />
          <Button variant="contained" onClick={saveParticipant}>
            {isEditMode ? 'Update Participant' : 'Save Participant'}
          </Button>
        </Stack>
      </Container>
    </Box>
  );
};

export default ParticipantFormPage;
