import { create } from 'zustand';
import type { Group, Participant, ParticipantFormInput, Program, SurveyResponse } from '../models/types';
import { sqliteService } from '../services/sqliteService';

interface SurveyStore {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  programs: Program[];
  groups: Group[];
  participants: Participant[];
  surveyResponses: SurveyResponse[];
  selectedProgramId: string | null;
  selectedGroupId: string | null;
  initApp: () => Promise<void>;
  selectProgram: (programId: string) => Promise<void>;
  selectGroup: (groupId: string) => Promise<void>;
  refreshPrograms: () => Promise<void>;
  refreshGroups: () => Promise<void>;
  refreshParticipants: () => Promise<void>;
  refreshSurveyResponsesForGroup: () => Promise<void>;
  addProgram: (name: string) => Promise<void>;
  updateProgram: (id: string, name: string) => Promise<void>;
  deleteProgram: (id: string) => Promise<void>;
  addGroup: (name: string) => Promise<void>;
  updateGroup: (id: string, name: string) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  addParticipant: (input: ParticipantFormInput) => Promise<void>;
  updateParticipant: (id: string, input: ParticipantFormInput) => Promise<void>;
  deleteParticipant: (id: string) => Promise<void>;
  getParticipantSurveyResponses: (participantId: string) => Promise<SurveyResponse[]>;
  saveParticipantSurveyResponses: (
    participantId: string,
    responses: Array<{ question: string; answer: string }>
  ) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AUTH_STORAGE_KEY = 'surveynest_auth';

const withErrorHandling = async (
  set: (partial: Partial<SurveyStore>) => void,
  operation: () => Promise<void>
) => {
  try {
    set({ error: null, loading: true });
    await operation();
  } catch (error) {
    set({
      error: error instanceof Error ? error.message : 'Unexpected error occurred.'
    });
  } finally {
    set({ loading: false });
  }
};

export const useSurveyStore = create<SurveyStore>((set, get) => ({
  initialized: false,
  loading: false,
  error: null,
  isAuthenticated: localStorage.getItem(AUTH_STORAGE_KEY) === '1',
  programs: [],
  groups: [],
  participants: [],
  surveyResponses: [],
  selectedProgramId: null,
  selectedGroupId: null,

  initApp: async () => {
    await withErrorHandling(set, async () => {
      await sqliteService.init();
      const programs = await sqliteService.getPrograms();
      set({ programs, initialized: true });
    });
  },

  selectProgram: async (programId: string) => {
    set({
      selectedProgramId: programId,
      selectedGroupId: null,
      participants: [],
      surveyResponses: []
    });
    await get().refreshGroups();
  },

  selectGroup: async (groupId: string) => {
    set({ selectedGroupId: groupId });
    await withErrorHandling(set, async () => {
      const participants = await sqliteService.getParticipants(groupId);
      const responses = await sqliteService.getSurveyResponsesByGroup(groupId);
      set({ participants, surveyResponses: responses });
    });
  },

  refreshPrograms: async () => {
    await withErrorHandling(set, async () => {
      const programs = await sqliteService.getPrograms();
      set({ programs });
    });
  },

  refreshGroups: async () => {
    await withErrorHandling(set, async () => {
      const { selectedProgramId } = get();
      if (!selectedProgramId) {
        set({ groups: [] });
        return;
      }
      const groups = await sqliteService.getGroups(selectedProgramId);
      set({ groups });
    });
  },

  refreshParticipants: async () => {
    await withErrorHandling(set, async () => {
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        set({ participants: [] });
        return;
      }
      const participants = await sqliteService.getParticipants(selectedGroupId);
      set({ participants });
    });
  },

  refreshSurveyResponsesForGroup: async () => {
    await withErrorHandling(set, async () => {
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        set({ surveyResponses: [] });
        return;
      }
      const surveyResponses = await sqliteService.getSurveyResponsesByGroup(selectedGroupId);
      set({ surveyResponses });
    });
  },

  addProgram: async (name: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.addProgram(name);
      const programs = await sqliteService.getPrograms();
      set({ programs });
    });
  },

  updateProgram: async (id: string, name: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.updateProgram(id, name);
      const programs = await sqliteService.getPrograms();
      set({ programs });
    });
  },

  deleteProgram: async (id: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.deleteProgram(id);
      const programs = await sqliteService.getPrograms();
      const selectedProgramId = get().selectedProgramId === id ? null : get().selectedProgramId;
      set({
        programs,
        selectedProgramId,
        groups: selectedProgramId ? get().groups : [],
        selectedGroupId: selectedProgramId ? get().selectedGroupId : null,
        participants: selectedProgramId ? get().participants : [],
        surveyResponses: selectedProgramId ? get().surveyResponses : []
      });
    });
  },

  addGroup: async (name: string) => {
    await withErrorHandling(set, async () => {
      const { selectedProgramId } = get();
      if (!selectedProgramId) {
        return;
      }
      await sqliteService.addGroup(selectedProgramId, name);
      const groups = await sqliteService.getGroups(selectedProgramId);
      set({ groups });
    });
  },

  updateGroup: async (id: string, name: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.updateGroup(id, name);
      const { selectedProgramId } = get();
      if (!selectedProgramId) {
        return;
      }
      const groups = await sqliteService.getGroups(selectedProgramId);
      set({ groups });
    });
  },

  deleteGroup: async (id: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.deleteGroup(id);
      const { selectedProgramId, selectedGroupId } = get();
      if (!selectedProgramId) {
        return;
      }
      const groups = await sqliteService.getGroups(selectedProgramId);
      if (selectedGroupId === id) {
        set({
          groups,
          selectedGroupId: null,
          participants: [],
          surveyResponses: []
        });
        return;
      }
      set({ groups });
    });
  },

  addParticipant: async (input: ParticipantFormInput) => {
    await withErrorHandling(set, async () => {
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        return;
      }
      await sqliteService.addParticipant(selectedGroupId, input);
      const participants = await sqliteService.getParticipants(selectedGroupId);
      set({ participants });
    });
  },

  updateParticipant: async (id: string, input: ParticipantFormInput) => {
    await withErrorHandling(set, async () => {
      await sqliteService.updateParticipant(id, input);
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        return;
      }
      const participants = await sqliteService.getParticipants(selectedGroupId);
      set({ participants });
    });
  },

  deleteParticipant: async (id: string) => {
    await withErrorHandling(set, async () => {
      await sqliteService.deleteParticipant(id);
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        return;
      }
      const [participants, responses] = await Promise.all([
        sqliteService.getParticipants(selectedGroupId),
        sqliteService.getSurveyResponsesByGroup(selectedGroupId)
      ]);
      set({ participants, surveyResponses: responses });
    });
  },

  getParticipantSurveyResponses: async (participantId: string) =>
    sqliteService.getSurveyResponsesByParticipant(participantId),

  saveParticipantSurveyResponses: async (participantId, responses) => {
    await withErrorHandling(set, async () => {
      await sqliteService.replaceSurveyResponses(participantId, responses);
      const { selectedGroupId } = get();
      if (!selectedGroupId) {
        return;
      }
      const surveyResponses = await sqliteService.getSurveyResponsesByGroup(selectedGroupId);
      set({ surveyResponses });
    });
  },

  login: async (email: string, password: string) => {
    await withErrorHandling(set, async () => {
      void email;
      void password;
      localStorage.setItem(AUTH_STORAGE_KEY, '1');
      set({ isAuthenticated: true });
    });
  },

  logout: () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    set({ isAuthenticated: false });
  }
}));
