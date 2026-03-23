import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Chip,
  Container,
  Divider,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import GroupWorkOutlinedIcon from '@mui/icons-material/GroupWorkOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import { sqliteService } from '../services/sqliteService';
import AppBottomTabs from '../components/AppBottomTabs';

interface ReportStats {
  programs: number;
  groups: number;
  participants: number;
  responses: number;
}

interface EventReport {
  eventId: string;
  eventName: string;
  programName: string;
  beneficiaries: number;
  surveyResponses: number;
  completedBeneficiaries: number;
}

interface SurveyCallLog {
  participantId: string;
  beneficiaryName: string;
  phone: string;
  programId: string;
  groupId: string;
  startedAt: number;
  savedAt: number;
  durationSeconds: number;
  responseCount: number;
}

const CALL_LOGS_STORAGE_KEY = 'surveynest_survey_call_logs';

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

const ReportsPage: React.FC = () => {
  const [stats, setStats] = useState<ReportStats>({
    programs: 0,
    groups: 0,
    participants: 0,
    responses: 0
  });
  const [eventReports, setEventReports] = useState<EventReport[]>([]);
  const [callLogs, setCallLogs] = useState<SurveyCallLog[]>([]);

  useEffect(() => {
    const loadReportStats = async () => {
      const programs = await sqliteService.getPrograms();
      const groupsNested = await Promise.all(programs.map((program) => sqliteService.getGroups(program.id)));
      const groups = groupsNested.flat();
      const participantsNested = await Promise.all(
        groups.map((group) => sqliteService.getParticipants(group.id))
      );
      const participants = participantsNested.flat();
      const responsesNested = await Promise.all(
        participants.map((participant) => sqliteService.getSurveyResponsesByParticipant(participant.id))
      );
      const responses = responsesNested.flat();
      const responsesByParticipant = new Map<string, number>();
      responses.forEach((item) => {
        responsesByParticipant.set(item.participantId, (responsesByParticipant.get(item.participantId) ?? 0) + 1);
      });

      setStats({
        programs: programs.length,
        groups: groups.length,
        participants: participants.length,
        responses: responses.length
      });

      const participantCountByGroup = new Map<string, number>();
      const completedCountByGroup = new Map<string, number>();
      const responseCountByGroup = new Map<string, number>();

      participants.forEach((participant) => {
        participantCountByGroup.set(
          participant.groupId,
          (participantCountByGroup.get(participant.groupId) ?? 0) + 1
        );
        const participantResponseCount = responsesByParticipant.get(participant.id) ?? 0;
        if (participantResponseCount > 0) {
          completedCountByGroup.set(
            participant.groupId,
            (completedCountByGroup.get(participant.groupId) ?? 0) + 1
          );
        }
        responseCountByGroup.set(
          participant.groupId,
          (responseCountByGroup.get(participant.groupId) ?? 0) + participantResponseCount
        );
      });

      const programNameById = new Map(programs.map((program) => [program.id, program.name]));
      const reports = groups.map((group) => ({
        eventId: group.id,
        eventName: group.name,
        programName: programNameById.get(group.programId) ?? 'Unknown Program',
        beneficiaries: participantCountByGroup.get(group.id) ?? 0,
        surveyResponses: responseCountByGroup.get(group.id) ?? 0,
        completedBeneficiaries: completedCountByGroup.get(group.id) ?? 0
      }));
      setEventReports(reports);
      setCallLogs(safeParse<SurveyCallLog[]>(localStorage.getItem(CALL_LOGS_STORAGE_KEY), []));
    };

    void loadReportStats();
  }, []);

  const eventMap = useMemo(
    () => new Map(eventReports.map((eventReport) => [eventReport.eventId, eventReport])),
    [eventReports]
  );
  const recentLogs = useMemo(
    () => [...callLogs].sort((a, b) => b.savedAt - a.savedAt).slice(0, 8),
    [callLogs]
  );

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 60 }}>
          <InsightsOutlinedIcon sx={{ mr: 1, color: '#2f80ed' }} />
          <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1, color: '#111827' }}>
            Reports
          </Typography>
          <IconButton>
            <MoreVertIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 2.5 }}>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          Event-level statistics and all survey reports by event.
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
          <Box>
            <Paper elevation={0} sx={{ p: 2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
              <Stack spacing={0.5}>
                <AssessmentOutlinedIcon sx={{ color: '#2f80ed' }} />
                <Typography variant="caption" color="text.secondary">
                  Programs
                </Typography>
                <Typography variant="h6" fontWeight={700}>
                  {stats.programs}
                </Typography>
              </Stack>
            </Paper>
          </Box>
          <Box>
            <Paper elevation={0} sx={{ p: 2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
              <Stack spacing={0.5}>
                <GroupWorkOutlinedIcon sx={{ color: '#7c3aed' }} />
                <Typography variant="caption" color="text.secondary">
                  Groups
                </Typography>
                <Typography variant="h6" fontWeight={700}>
                  {stats.groups}
                </Typography>
              </Stack>
            </Paper>
          </Box>
          <Box>
            <Paper elevation={0} sx={{ p: 2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
              <Stack spacing={0.5}>
                <PeopleAltOutlinedIcon sx={{ color: '#0f8a56' }} />
                <Typography variant="caption" color="text.secondary">
                  Participants
                </Typography>
                <Typography variant="h6" fontWeight={700}>
                  {stats.participants}
                </Typography>
              </Stack>
            </Paper>
          </Box>
          <Box>
            <Paper elevation={0} sx={{ p: 2, border: '1px solid #e7e9ef', borderRadius: 1.2 }}>
              <Stack spacing={0.5}>
                <ChecklistRoundedIcon sx={{ color: '#d99000' }} />
                <Typography variant="caption" color="text.secondary">
                  Survey Responses
                </Typography>
                <Typography variant="h6" fontWeight={700}>
                  {stats.responses}
                </Typography>
              </Stack>
            </Paper>
          </Box>
        </Box>

        <Typography variant="subtitle1" sx={{ mt: 2.5, mb: 1, color: '#6b7280', letterSpacing: '0.08em' }}>
          EVENT STATISTICS
        </Typography>
        <Stack spacing={1.2}>
          {eventReports.map((eventReport) => {
            const completionRate = eventReport.beneficiaries
              ? Math.round((eventReport.completedBeneficiaries / eventReport.beneficiaries) * 100)
              : 0;
            return (
              <Paper
                key={eventReport.eventId}
                elevation={0}
                sx={{ p: 1.5, border: '1px solid #e7e9ef', borderRadius: 1.2 }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {eventReport.eventName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {eventReport.programName}
                    </Typography>
                  </Box>
                  <Chip label={`${completionRate}% complete`} size="small" color="primary" variant="outlined" />
                </Stack>
                <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Participants: <strong>{eventReport.beneficiaries}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Responses: <strong>{eventReport.surveyResponses}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Completed: <strong>{eventReport.completedBeneficiaries}</strong>
                  </Typography>
                </Stack>
              </Paper>
            );
          })}
          {eventReports.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No events available yet.
            </Typography>
          ) : null}
        </Stack>

        <Typography variant="subtitle1" sx={{ mt: 2.5, mb: 1, color: '#6b7280', letterSpacing: '0.08em' }}>
          RECENT SURVEY REPORTS
        </Typography>
        <Stack spacing={1}>
          {recentLogs.map((log, index) => {
            const eventInfo = eventMap.get(log.groupId);
            return (
              <Paper
                key={`${log.participantId}-${log.savedAt}-${index}`}
                elevation={0}
                sx={{ p: 1.4, border: '1px solid #e7e9ef', borderRadius: 1.2 }}
              >
                <Typography variant="body2" fontWeight={700}>
                  {log.beneficiaryName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {eventInfo?.eventName ?? 'Unknown Event'} • {eventInfo?.programName ?? 'Unknown Program'}
                </Typography>
                <Divider sx={{ my: 0.8 }} />
                <Stack direction="row" spacing={2}>
                  <Typography variant="caption" color="text.secondary">
                    Duration: <strong>{Math.round(log.durationSeconds / 60)}m</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Responses: <strong>{log.responseCount}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(log.savedAt).toLocaleDateString()}
                  </Typography>
                </Stack>
              </Paper>
            );
          })}
          {recentLogs.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No saved survey reports yet.
            </Typography>
          ) : null}
        </Stack>
      </Container>

      <AppBottomTabs activeTab="reports" />
    </Box>
  );
};

export default ReportsPage;
