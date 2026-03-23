import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Toolbar,
  Typography
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useHistory, useParams } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';

interface RouteParams {
  programId: string;
  groupId: string;
  participantId: string;
}

interface CookstoveSurveyForm {
  householdName: string;
  village: string;
  cookstoveType: string;
  installationDate: string;
  dailyUsageHours: string;
  fuelType: string;
  primaryCookName: string;
  smokeReductionRating: string;
  issuesObserved: string;
  maintenanceNeeded: string;
  safetyConcerns: string;
  overallFeedback: string;
  followUpRequired: string;
  followUpNotes: string;
}

const DEFAULT_FORM: CookstoveSurveyForm = {
  householdName: '',
  village: '',
  cookstoveType: '',
  installationDate: '',
  dailyUsageHours: '',
  fuelType: '',
  primaryCookName: '',
  smokeReductionRating: '',
  issuesObserved: '',
  maintenanceNeeded: '',
  safetyConcerns: '',
  overallFeedback: '',
  followUpRequired: '',
  followUpNotes: ''
};

const FORM_QUESTION_MAP: Record<keyof CookstoveSurveyForm, string> = {
  householdName: 'Household Name',
  village: 'Village / Area',
  cookstoveType: 'Cookstove Type',
  installationDate: 'Installation Date',
  dailyUsageHours: 'Average Daily Usage (hours)',
  fuelType: 'Fuel Type Used',
  primaryCookName: 'Primary Cook Name',
  smokeReductionRating: 'Smoke Reduction Rating (1-5)',
  issuesObserved: 'Issues Observed',
  maintenanceNeeded: 'Maintenance Needed',
  safetyConcerns: 'Any Safety Concerns',
  overallFeedback: 'Overall Participant Feedback',
  followUpRequired: 'Follow-up Required',
  followUpNotes: 'Follow-up Notes'
};

const CALL_LOGS_STORAGE_KEY = 'surveynest_survey_call_logs';
const requiredFields: Array<keyof CookstoveSurveyForm> = [
  'householdName',
  'village',
  'cookstoveType',
  'fuelType',
  'overallFeedback'
];

const toResponseArray = (form: CookstoveSurveyForm) =>
  (Object.keys(FORM_QUESTION_MAP) as Array<keyof CookstoveSurveyForm>)
    .map((key) => ({
      question: FORM_QUESTION_MAP[key],
      answer: form[key].trim()
    }))
    .filter((item) => item.answer);

const fromResponseArray = (responses: Array<{ question: string; answer: string }>): CookstoveSurveyForm => {
  const reverseMap = new Map<string, keyof CookstoveSurveyForm>(
    (Object.keys(FORM_QUESTION_MAP) as Array<keyof CookstoveSurveyForm>).map((key) => [
      FORM_QUESTION_MAP[key],
      key
    ])
  );
  const nextForm = { ...DEFAULT_FORM };
  responses.forEach((item) => {
    const fieldKey = reverseMap.get(item.question);
    if (!fieldKey) {
      return;
    }
    nextForm[fieldKey] = item.answer;
  });
  return nextForm;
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

const SurveyFormPage: React.FC = () => {
  const history = useHistory();
  const { programId, groupId, participantId } = useParams<RouteParams>();
  const { participants, selectGroup, getParticipantSurveyResponses, saveParticipantSurveyResponses } =
    useSurveyStore();
  const [form, setForm] = useState<CookstoveSurveyForm>(DEFAULT_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const sessionStorageKey = useMemo(
    () => `surveynest_survey_session_${participantId}`,
    [participantId]
  );
  const participant = useMemo(
    () => participants.find((item) => item.id === participantId),
    [participantId, participants]
  );

  useEffect(() => {
    const setup = async () => {
      await selectGroup(groupId);
      const existing = await getParticipantSurveyResponses(participantId);
      if (existing.length > 0) {
        setForm(fromResponseArray(existing));
      }
      const existingSession = safeParse<{ startedAt: number; phone?: string } | null>(
        localStorage.getItem(sessionStorageKey),
        null
      );
      if (!existingSession) {
        localStorage.setItem(
          sessionStorageKey,
          JSON.stringify({
            startedAt: Date.now(),
            phone: participant?.phone ?? ''
          })
        );
      }
    };
    void setup();
  }, [getParticipantSurveyResponses, groupId, participant?.phone, participantId, selectGroup, sessionStorageKey]);

  const setField = (key: keyof CookstoveSurveyForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const saveSurvey = async () => {
    for (const field of requiredFields) {
      if (!form[field].trim()) {
        setValidationError('Please fill all required cookstove survey fields.');
        return;
      }
    }
    setValidationError(null);

    const responses = toResponseArray(form);
    await saveParticipantSurveyResponses(participantId, responses);

    const session = safeParse<{ startedAt: number; phone?: string } | null>(
      localStorage.getItem(sessionStorageKey),
      null
    );
    const startedAt = session?.startedAt ?? Date.now();
    const savedAt = Date.now();
    const durationSeconds = Math.max(0, Math.floor((savedAt - startedAt) / 1000));

    const existingLogs = safeParse<
      Array<{
        participantId: string;
        beneficiaryName: string;
        phone: string;
        programId: string;
        groupId: string;
        startedAt: number;
        savedAt: number;
        durationSeconds: number;
        responseCount: number;
      }>
    >(localStorage.getItem(CALL_LOGS_STORAGE_KEY), []);

    existingLogs.unshift({
      participantId,
      beneficiaryName: participant?.name ?? 'Participant',
      phone: participant?.phone ?? session?.phone ?? '',
      programId,
      groupId,
      startedAt,
      savedAt,
      durationSeconds,
      responseCount: responses.length
    });
    localStorage.setItem(CALL_LOGS_STORAGE_KEY, JSON.stringify(existingLogs));
    localStorage.removeItem(sessionStorageKey);

    history.replace(`/program/${programId}/group/${groupId}`);
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="transparent" elevation={0}>
        <Toolbar sx={{ borderBottom: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => history.push(`/program/${programId}/group/${groupId}/participant/${participantId}/details`)}
          >
            Back
          </Button>
          <Typography variant="h6">{participant?.name ?? 'Participant'} Survey</Typography>
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Stack spacing={2}>
          {validationError ? <Alert severity="warning">{validationError}</Alert> : null}

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Cookstove Query Section
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="Household Name *"
                value={form.householdName}
                onChange={(event) => setField('householdName', event.target.value)}
              />
              <TextField
                label="Village / Area *"
                value={form.village}
                onChange={(event) => setField('village', event.target.value)}
              />
              <FormControl>
                <InputLabel id="cookstove-type-label">Cookstove Type *</InputLabel>
                <Select
                  labelId="cookstove-type-label"
                  label="Cookstove Type *"
                  value={form.cookstoveType}
                  onChange={(event) => setField('cookstoveType', String(event.target.value))}
                >
                  <MenuItem value="ICS Standard">ICS Standard</MenuItem>
                  <MenuItem value="ICS Double Burner">ICS Double Burner</MenuItem>
                  <MenuItem value="LPG Hybrid">LPG Hybrid</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Installation Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form.installationDate}
                onChange={(event) => setField('installationDate', event.target.value)}
              />
              <TextField
                label="Average Daily Usage (hours)"
                type="number"
                value={form.dailyUsageHours}
                onChange={(event) => setField('dailyUsageHours', event.target.value)}
              />
              <TextField
                label="Fuel Type Used *"
                value={form.fuelType}
                onChange={(event) => setField('fuelType', event.target.value)}
              />
              <TextField
                label="Primary Cook Name"
                value={form.primaryCookName}
                onChange={(event) => setField('primaryCookName', event.target.value)}
              />
              <TextField
                label="Smoke Reduction Rating (1-5)"
                type="number"
                value={form.smokeReductionRating}
                onChange={(event) => setField('smokeReductionRating', event.target.value)}
              />
              <TextField
                label="Issues Observed"
                multiline
                minRows={2}
                value={form.issuesObserved}
                onChange={(event) => setField('issuesObserved', event.target.value)}
              />
              <FormControl>
                <InputLabel id="maintenance-label">Maintenance Needed</InputLabel>
                <Select
                  labelId="maintenance-label"
                  label="Maintenance Needed"
                  value={form.maintenanceNeeded}
                  onChange={(event) => setField('maintenanceNeeded', String(event.target.value))}
                >
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Any Safety Concerns"
                multiline
                minRows={2}
                value={form.safetyConcerns}
                onChange={(event) => setField('safetyConcerns', event.target.value)}
              />
            </Stack>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Feedback Section
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="Overall Participant Feedback *"
                multiline
                minRows={3}
                value={form.overallFeedback}
                onChange={(event) => setField('overallFeedback', event.target.value)}
              />
              <FormControl>
                <InputLabel id="followup-label">Follow-up Required</InputLabel>
                <Select
                  labelId="followup-label"
                  label="Follow-up Required"
                  value={form.followUpRequired}
                  onChange={(event) => setField('followUpRequired', String(event.target.value))}
                >
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Follow-up Notes"
                multiline
                minRows={2}
                value={form.followUpNotes}
                onChange={(event) => setField('followUpNotes', event.target.value)}
              />
            </Stack>
          </Paper>

          <Button variant="contained" onClick={saveSurvey}>
            Save Survey Responses
          </Button>
        </Stack>
      </Container>
    </Box>
  );
};

export default SurveyFormPage;
