import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fab,
  InputBase,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded';
import AssignmentTurnedInRoundedIcon from '@mui/icons-material/AssignmentTurnedInRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useHistory } from 'react-router-dom';
import { useSurveyStore } from '../store/useSurveyStore';
import { sqliteService } from '../services/sqliteService';
import AppBottomTabs from '../components/AppBottomTabs';
import MainTabNavbar from '../components/MainTabNavbar';

const DEFAULT_PROGRAMS = ['KPT', 'Baseline'];
const DEFAULT_GROUPS_BY_PROGRAM: Record<string, string[]> = {
  KPT: ['KPT1', 'KPT2'],
  Baseline: ['Baseline 1']
};

const PROGRAM_ICONS = [
  FolderOpenRoundedIcon,
  AssignmentTurnedInRoundedIcon,
  AssessmentRoundedIcon,
  ForumRoundedIcon
];

const formatUpdatedLabel = (createdAt: string): string => {
  const created = new Date(createdAt);
  const diffMs = Date.now() - created.getTime();
  const diffDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  if (diffDays <= 1) {
    return 'Last updated today';
  }
  if (diffDays < 7) {
    return `Last updated ${diffDays} days ago`;
  }
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) {
    return `Last updated ${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;
  }
  return `Last updated ${created.toLocaleDateString()}`;
};

const DashboardPage: React.FC = () => {
  const history = useHistory();
  const {
    initApp,
    initialized,
    loading,
    error,
    programs,
    addProgram,
    updateProgram,
    deleteProgram
  } = useSurveyStore();

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [newProgramName, setNewProgramName] = useState('');
  const [pendingName, setPendingName] = useState('');
  const [groupCountByProgramId, setGroupCountByProgramId] = useState<Record<string, number>>({});
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const [menuProgramId, setMenuProgramId] = useState<string | null>(null);

  useEffect(() => {
    const setup = async () => {
      if (!initialized) {
        await initApp();
      }
    };
    void setup();
  }, [initApp, initialized]);

  useEffect(() => {
    const seedDefaultData = async () => {
      if (!initialized) {
        return;
      }

      if (programs.length === 0) {
        for (const name of DEFAULT_PROGRAMS) {
          await addProgram(name);
        }
      }

      const latestPrograms = await sqliteService.getPrograms();
      for (const program of latestPrograms) {
        const targetGroups = DEFAULT_GROUPS_BY_PROGRAM[program.name];
        if (!targetGroups || targetGroups.length === 0) {
          continue;
        }
        const existingGroups = await sqliteService.getGroups(program.id);
        const existingGroupNames = new Set(existingGroups.map((group) => group.name.toLowerCase()));
        for (const groupName of targetGroups) {
          if (existingGroupNames.has(groupName.toLowerCase())) {
            continue;
          }
          await sqliteService.addGroup(program.id, groupName);
        }
      }
    };
    void seedDefaultData();
  }, [addProgram, initialized, programs.length]);

  useEffect(() => {
    const loadGroupCounts = async () => {
      const countsEntries = await Promise.all(
        programs.map(async (program) => {
          const programGroups = await sqliteService.getGroups(program.id);
          return [program.id, programGroups.length] as const;
        })
      );
      setGroupCountByProgramId(Object.fromEntries(countsEntries));
    };
    void loadGroupCounts();
  }, [programs]);

  const activeEditingProgram = useMemo(
    () => programs.find((program) => program.id === editingProgramId),
    [editingProgramId, programs]
  );
  const filteredPrograms = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return programs;
    }
    return programs.filter((program) => program.name.toLowerCase().includes(normalizedQuery));
  }, [programs, searchQuery]);

  return (
    <Box sx={{ minHeight: '100vh', pb: 12, bgcolor: 'background.default' }}>
      <MainTabNavbar />
      <Container maxWidth="sm" sx={{ py: 3 }}>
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
              mb: 1.5
            }}
          >
            <SearchIcon sx={{ color: '#94a3b8', mr: 1 }} />
            <InputBase
              autoFocus
              placeholder="Search programs..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              sx={{ flexGrow: 1, fontSize: '0.95rem' }}
            />
            <IconButton
              size="small"
              onClick={() => {
                setSearchVisible(false);
                setSearchQuery('');
              }}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>
        ) : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {loading && !programs.length ? (
          <Typography color="text.secondary">Loading programs...</Typography>
        ) : null}

        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75, mt: 0.5 }}>
          <Typography variant="subtitle2" sx={{ color: '#64748b', letterSpacing: '0.06em', fontWeight: 600, fontSize: '0.78rem' }}>
            RECENT PROGRAMS
          </Typography>
        </Stack>
        <Stack spacing={1.5}>
          {filteredPrograms.map((program, index) => {
            const IconComponent = PROGRAM_ICONS[index % PROGRAM_ICONS.length];
            return (
              <Paper
                key={program.id}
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
                onClick={() => history.push(`/program/${program.id}`)}
              >
                <Box
                  sx={{
                    width: 54,
                    height: 54,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: ['#e8f0ff', '#e7f8ef', '#fff1e5', '#f2eaff'][index % 4],
                    color: ['#2f80ed', '#16a34a', '#ea580c', '#7c3aed'][index % 4]
                  }}
                >
                  <IconComponent />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body1" fontWeight={700} sx={{ color: '#1e293b', mb: 0.2 }}>
                    {program.name} Program
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {groupCountByProgramId[program.id] ?? 0} groups
                    <Box component="span" sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: '#94a3b8' }} />
                    {formatUpdatedLabel(program.createdAt)}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  onClick={(event) => {
                    event.stopPropagation();
                    setMenuAnchorEl(event.currentTarget);
                    setMenuProgramId(program.id);
                  }}
                >
                  <MoreVertIcon fontSize="small" />
                </IconButton>
              </Paper>
            );
          })}
        </Stack>
        {filteredPrograms.length === 0 && !loading ? (
          <Typography color="text.secondary">
            {searchQuery ? 'No matching programs found.' : 'No programs yet. Tap + to add one.'}
          </Typography>
        ) : null}
      </Container>
      <Fab
        color="primary"
        sx={{
          position: 'fixed',
          right: 22,
          bottom: 86,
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
      <AppBottomTabs activeTab="programs" />
      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl)}
        onClose={() => {
          setMenuAnchorEl(null);
          setMenuProgramId(null);
        }}
      >
        <MenuItem
          onClick={() => {
            if (!menuProgramId) {
              return;
            }
            const targetProgram = programs.find((program) => program.id === menuProgramId);
            if (!targetProgram) {
              return;
            }
            setEditingProgramId(targetProgram.id);
            setPendingName(targetProgram.name);
            setMenuAnchorEl(null);
          }}
        >
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={async () => {
            if (!menuProgramId) {
              return;
            }
            await deleteProgram(menuProgramId);
            setMenuAnchorEl(null);
            setMenuProgramId(null);
          }}
        >
          <ListItemIcon>
            <DeleteOutlineRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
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
        <DialogTitle sx={{ fontWeight: 800, color: '#1e293b', pb: 0.5 }}>Create Program</DialogTitle>
        <Typography variant="body2" sx={{ color: '#64748b', px: 3, mb: 1, fontSize: '0.84rem' }}>
          Organize your groups, participants, and surveys under this program.
        </Typography>
        <DialogContent sx={{ pb: 1.5 }}>
          <TextField
            fullWidth
            autoFocus
            margin="dense"
            placeholder="Enter program name (e.g., KPT)"
            value={newProgramName}
            onChange={(event) => setNewProgramName(event.target.value)}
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
              const name = newProgramName.trim();
              if (!name) {
                return;
              }
              await addProgram(name);
              setNewProgramName('');
              setShowAddDialog(false);
            }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(activeEditingProgram)}
        onClose={() => {
          setEditingProgramId(null);
          setPendingName('');
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: { borderRadius: 4, p: 1, boxShadow: '0 16px 40px rgba(0,0,0,0.12)' }
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#1e293b', pb: 0.5 }}>Edit Program</DialogTitle>
        <Typography variant="body2" sx={{ color: '#64748b', px: 3, mb: 1, fontSize: '0.84rem' }}>
          Update the name of this program.
        </Typography>
        <DialogContent sx={{ pb: 1.5 }}>
          <TextField
            fullWidth
            autoFocus
            margin="dense"
            placeholder="Enter program name"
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
              setEditingProgramId(null);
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
              if (!editingProgramId) {
                return;
              }
              const name = pendingName.trim();
              if (!name) {
                return;
              }
              await updateProgram(editingProgramId, name);
              setEditingProgramId(null);
              setPendingName('');
            }}
          >
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DashboardPage;
