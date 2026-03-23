import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fab,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Toolbar,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useHistory, useParams } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';
import { sqliteService } from '../services/sqliteService';

interface RouteParams {
  programId: string;
}

const ProgramPage: React.FC = () => {
  const { programId } = useParams<RouteParams>();
  const history = useHistory();
  const {
    programs,
    groups,
    error,
    selectProgram,
    addGroup,
    updateGroup,
    deleteGroup
  } = useSurveyStore();

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [pendingName, setPendingName] = useState('');
  const [eventMenuAnchorEl, setEventMenuAnchorEl] = useState<null | HTMLElement>(null);
  const [eventMenuGroupId, setEventMenuGroupId] = useState<string | null>(null);
  const [participantsByGroupId, setParticipantsByGroupId] = useState<Record<string, number>>({});

  useEffect(() => {
    const loadGroups = async () => {
      await selectProgram(programId);
    };
    void loadGroups();
  }, [programId, selectProgram]);

  const program = useMemo(
    () => programs.find((item) => item.id === programId),
    [programId, programs]
  );
  const activeEditingGroup = useMemo(
    () => groups.find((group) => group.id === editingGroupId),
    [editingGroupId, groups]
  );

  useEffect(() => {
    const loadParticipantCounts = async () => {
      const entries = await Promise.all(
        groups.map(async (group) => {
          const participants = await sqliteService.getParticipants(group.id);
          return [group.id, participants.length] as const;
        })
      );
      setParticipantsByGroupId(Object.fromEntries(entries));
    };
    void loadParticipantCounts();
  }, [groups]);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: '1px solid', borderColor: '#e8ebf2' }}
      >
        <Toolbar sx={{ minHeight: 60, gap: 0.5 }}>
          <IconButton edge="start" onClick={() => history.push('/')}>
            <ArrowBackIcon />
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
              {program?.name ?? 'Program'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#6b7280' }}>
              Managed by Operations Team
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>
      <Container maxWidth="sm" sx={{ py: 3 }}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.75 }}>
          <Typography variant="subtitle1" sx={{ color: '#93a0b2', letterSpacing: '0.08em' }}>
            PROGRAM EVENTS
          </Typography>
          <Chip
            label={`${groups.length} active events`}
            size="small"
            sx={{ bgcolor: '#e0f2fe', color: '#0284c7', fontWeight: 600, fontSize: '0.75rem' }}
          />
        </Stack>

        <Stack spacing={1.6}>
          {groups.map((group, index) => (
            <Paper
              key={group.id}
              elevation={0}
              sx={{
                p: 1.8,
                borderRadius: 3,
                border: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(148, 163, 184, 0.05)',
                transition: 'all 0.15s ease-out',
                bgcolor: '#ffffff',
                '&:active': { transform: 'scale(0.975)', bgcolor: '#f8fafc' }
              }}
              onClick={() => history.push(`/program/${programId}/group/${group.id}`)}
            >
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: ['#f1f5f9', '#e0f2fe', '#fff7ed'][index % 3],
                  color: ['#475569', '#0284c7', '#ea580c'][index % 3]
                }}
              >
                <GroupsOutlinedIcon sx={{ fontSize: 26 }} />
              </Box>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 700,
                    color: '#111827',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {group.name}
                </Typography>
                <Stack direction="row" alignItems="center" spacing={0.8}>
                  <PeopleOutlineRoundedIcon sx={{ fontSize: 17, color: '#8a93a4' }} />
                  <Typography variant="body2" sx={{ color: '#697386' }}>
                    {participantsByGroupId[group.id] ?? 0} participants
                  </Typography>
                </Stack>
              </Box>
              <IconButton
                size="small"
                onClick={(event) => {
                  event.stopPropagation();
                  setEventMenuAnchorEl(event.currentTarget);
                  setEventMenuGroupId(group.id);
                }}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            </Paper>
          ))}
        </Stack>
        {groups.length === 0 ? (
          <Typography color="text.secondary">No events yet. Tap + to add one.</Typography>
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
        onClick={() => setShowAddDialog(true)}
      >
        <AddIcon sx={{ fontSize: 28 }} />
      </Fab>
      <Menu
        anchorEl={eventMenuAnchorEl}
        open={Boolean(eventMenuAnchorEl)}
        onClose={() => {
          setEventMenuAnchorEl(null);
          setEventMenuGroupId(null);
        }}
      >
        <MenuItem
          onClick={() => {
            if (!eventMenuGroupId) {
              return;
            }
            const targetEvent = groups.find((group) => group.id === eventMenuGroupId);
            if (!targetEvent) {
              return;
            }
            setEditingGroupId(targetEvent.id);
            setPendingName(targetEvent.name);
            setEventMenuAnchorEl(null);
            setEventMenuGroupId(null);
          }}
        >
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Update Event</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={async () => {
            if (!eventMenuGroupId) {
              return;
            }
            await deleteGroup(eventMenuGroupId);
            setEventMenuAnchorEl(null);
            setEventMenuGroupId(null);
          }}
        >
          <ListItemIcon>
            <DeleteOutlineRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete Event</ListItemText>
        </MenuItem>
      </Menu>
      <Dialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: { borderRadius: 4, p: 1, boxShadow: '0 16px 40px rgba(0,0,0,0.12)' }
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#1e293b', pb: 0.5 }}>Create Event</DialogTitle>
        <Typography variant="body2" sx={{ color: '#64748b', px: 3, mb: 1, fontSize: '0.84rem' }}>
          Define a new event cycle or group context for this program.
        </Typography>
        <DialogContent sx={{ pb: 1.5 }}>
          <TextField
            fullWidth
            autoFocus
            margin="dense"
            placeholder="Enter event name (e.g., KPT1)"
            value={newGroupName}
            onChange={(event) => setNewGroupName(event.target.value)}
            variant="outlined"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc',
                '& fieldset': { borderColor: '#e2e8f0' },
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderWidth: '1.5px' }
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setShowAddDialog(false)} sx={{ color: '#64748b', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disableElevation
            sx={{
              borderRadius: 3,
              px: 3.5,
              py: 1,
              background: 'linear-gradient(135deg, #2f80ed 0%, #00bfff 100%)',
              fontWeight: 700,
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #00a0e9 100%)'
              }
            }}
            onClick={async () => {
              const name = newGroupName.trim();
              if (!name) {
                return;
              }
              await addGroup(name);
              setNewGroupName('');
              setShowAddDialog(false);
            }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(activeEditingGroup)}
        onClose={() => {
          setEditingGroupId(null);
          setPendingName('');
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: { borderRadius: 4, p: 1, boxShadow: '0 16px 40px rgba(0,0,0,0.12)' }
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#1e293b', pb: 0.5 }}>Update Event</DialogTitle>
        <Typography variant="body2" sx={{ color: '#64748b', px: 3, mb: 1, fontSize: '0.84rem' }}>
          Update the name of this event cycle.
        </Typography>
        <DialogContent sx={{ pb: 1.5 }}>
          <TextField
            fullWidth
            autoFocus
            margin="dense"
            placeholder="Enter event name"
            value={pendingName}
            onChange={(event) => setPendingName(event.target.value)}
            variant="outlined"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc',
                '& fieldset': { borderColor: '#e2e8f0' },
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderWidth: '1.5px' }
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => {
              setEditingGroupId(null);
              setPendingName('');
            }}
            sx={{ color: '#64748b', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            disableElevation
            sx={{
              borderRadius: 3,
              px: 3.5,
              py: 1,
              background: 'linear-gradient(135deg, #2f80ed 0%, #00bfff 100%)',
              fontWeight: 700,
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #00a0e9 100%)'
              }
            }}
            onClick={async () => {
              if (!editingGroupId) {
                return;
              }
              const name = pendingName.trim();
              if (!name) {
                return;
              }
              await updateGroup(editingGroupId, name);
              setEditingGroupId(null);
              setPendingName('');
            }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProgramPage;
