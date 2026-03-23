import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection
} from '@capacitor-community/sqlite';
import type {
  Group,
  Participant,
  ParticipantFormInput,
  Program,
  SurveyResponse
} from '../models/types';

const DB_NAME = 'surveynest_db';

const TABLES_SQL = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS programs (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY NOT NULL,
    programId TEXT NOT NULL,
    name TEXT NOT NULL,
    FOREIGN KEY (programId) REFERENCES programs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS participants (
    id TEXT PRIMARY KEY NOT NULL,
    groupId TEXT NOT NULL,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    gender TEXT NOT NULL,
    phone TEXT NOT NULL,
    notes TEXT,
    FOREIGN KEY (groupId) REFERENCES groups(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS survey_responses (
    id TEXT PRIMARY KEY NOT NULL,
    participantId TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    FOREIGN KEY (participantId) REFERENCES participants(id) ON DELETE CASCADE
  );
`;

class SQLiteService {
  private sqlite = new SQLiteConnection(CapacitorSQLite);

  private db: SQLiteDBConnection | null = null;

  private initialized = false;

  private readonly platform = Capacitor.getPlatform();

  private readonly useLocalStorageFallback = this.platform === 'web';

  private randomId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private getFallbackData() {
    const raw = localStorage.getItem(DB_NAME);
    if (!raw) {
      return {
        programs: [] as Program[],
        groups: [] as Group[],
        participants: [] as Participant[],
        surveyResponses: [] as SurveyResponse[]
      };
    }
    return JSON.parse(raw) as {
      programs: Program[];
      groups: Group[];
      participants: Participant[];
      surveyResponses: SurveyResponse[];
    };
  }

  private setFallbackData(data: {
    programs: Program[];
    groups: Group[];
    participants: Participant[];
    surveyResponses: SurveyResponse[];
  }) {
    localStorage.setItem(DB_NAME, JSON.stringify(data));
  }

  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (this.useLocalStorageFallback) {
      this.initialized = true;
      return;
    }

    const isConn = await this.sqlite.isConnection(DB_NAME, false);
    this.db = isConn.result
      ? await this.sqlite.retrieveConnection(DB_NAME, false)
      : await this.sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);

    await this.db.open();
    await this.db.execute(TABLES_SQL);
    this.initialized = true;
  }

  private async query<T>(statement: string, values: unknown[] = []): Promise<T[]> {
    if (!this.db) {
      throw new Error('Database is not initialized.');
    }
    const result = await this.db.query(statement, values);
    return (result.values ?? []) as T[];
  }

  private async run(statement: string, values: unknown[] = []): Promise<void> {
    if (!this.db) {
      throw new Error('Database is not initialized.');
    }
    await this.db.run(statement, values);
  }

  async getPrograms(): Promise<Program[]> {
    if (this.useLocalStorageFallback) {
      return this.getFallbackData().programs;
    }
    return this.query<Program>('SELECT * FROM programs ORDER BY createdAt DESC');
  }

  async addProgram(name: string): Promise<void> {
    const program: Program = {
      id: this.randomId(),
      name,
      createdAt: new Date().toISOString()
    };
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.programs.unshift(program);
      this.setFallbackData(data);
      return;
    }
    await this.run('INSERT INTO programs (id, name, createdAt) VALUES (?, ?, ?)', [
      program.id,
      program.name,
      program.createdAt
    ]);
  }

  async updateProgram(id: string, name: string): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.programs = data.programs.map((program) =>
        program.id === id ? { ...program, name } : program
      );
      this.setFallbackData(data);
      return;
    }
    await this.run('UPDATE programs SET name = ? WHERE id = ?', [name, id]);
  }

  async deleteProgram(id: string): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      const programGroups = data.groups.filter((group) => group.programId === id).map((g) => g.id);
      const groupParticipants = data.participants
        .filter((participant) => programGroups.includes(participant.groupId))
        .map((p) => p.id);
      data.programs = data.programs.filter((program) => program.id !== id);
      data.groups = data.groups.filter((group) => group.programId !== id);
      data.participants = data.participants.filter(
        (participant) => !programGroups.includes(participant.groupId)
      );
      data.surveyResponses = data.surveyResponses.filter(
        (response) => !groupParticipants.includes(response.participantId)
      );
      this.setFallbackData(data);
      return;
    }
    await this.run('DELETE FROM programs WHERE id = ?', [id]);
  }

  async getGroups(programId: string): Promise<Group[]> {
    if (this.useLocalStorageFallback) {
      return this.getFallbackData().groups.filter((group) => group.programId === programId);
    }
    return this.query<Group>('SELECT * FROM groups WHERE programId = ? ORDER BY name ASC', [programId]);
  }

  async addGroup(programId: string, name: string): Promise<void> {
    const group: Group = { id: this.randomId(), programId, name };
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.groups.push(group);
      this.setFallbackData(data);
      return;
    }
    await this.run('INSERT INTO groups (id, programId, name) VALUES (?, ?, ?)', [
      group.id,
      group.programId,
      group.name
    ]);
  }

  async updateGroup(id: string, name: string): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.groups = data.groups.map((group) => (group.id === id ? { ...group, name } : group));
      this.setFallbackData(data);
      return;
    }
    await this.run('UPDATE groups SET name = ? WHERE id = ?', [name, id]);
  }

  async deleteGroup(id: string): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      const participantIds = data.participants
        .filter((participant) => participant.groupId === id)
        .map((participant) => participant.id);
      data.groups = data.groups.filter((group) => group.id !== id);
      data.participants = data.participants.filter((participant) => participant.groupId !== id);
      data.surveyResponses = data.surveyResponses.filter(
        (response) => !participantIds.includes(response.participantId)
      );
      this.setFallbackData(data);
      return;
    }
    await this.run('DELETE FROM groups WHERE id = ?', [id]);
  }

  async getParticipants(groupId: string): Promise<Participant[]> {
    if (this.useLocalStorageFallback) {
      return this.getFallbackData().participants.filter((participant) => participant.groupId === groupId);
    }
    return this.query<Participant>(
      'SELECT id, groupId, name, age, gender, phone, notes FROM participants WHERE groupId = ? ORDER BY name ASC',
      [groupId]
    );
  }

  async getAllParticipants(): Promise<Participant[]> {
    if (this.useLocalStorageFallback) {
      return [...this.getFallbackData().participants].sort((a, b) => a.name.localeCompare(b.name));
    }
    return this.query<Participant>(
      'SELECT id, groupId, name, age, gender, phone, notes FROM participants ORDER BY name ASC'
    );
  }

  async addParticipant(groupId: string, input: ParticipantFormInput): Promise<void> {
    const participant: Participant = {
      id: this.randomId(),
      groupId,
      ...input
    };
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.participants.push(participant);
      this.setFallbackData(data);
      return;
    }
    await this.run(
      'INSERT INTO participants (id, groupId, name, age, gender, phone, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        participant.id,
        participant.groupId,
        participant.name,
        participant.age,
        participant.gender,
        participant.phone,
        participant.notes ?? ''
      ]
    );
  }

  async updateParticipant(id: string, input: ParticipantFormInput): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.participants = data.participants.map((participant) =>
        participant.id === id ? { ...participant, ...input } : participant
      );
      this.setFallbackData(data);
      return;
    }
    await this.run(
      'UPDATE participants SET name = ?, age = ?, gender = ?, phone = ?, notes = ? WHERE id = ?',
      [input.name, input.age, input.gender, input.phone, input.notes ?? '', id]
    );
  }

  async deleteParticipant(id: string): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.participants = data.participants.filter((participant) => participant.id !== id);
      data.surveyResponses = data.surveyResponses.filter((response) => response.participantId !== id);
      this.setFallbackData(data);
      return;
    }
    await this.run('DELETE FROM participants WHERE id = ?', [id]);
  }

  async getSurveyResponsesByParticipant(participantId: string): Promise<SurveyResponse[]> {
    if (this.useLocalStorageFallback) {
      return this.getFallbackData().surveyResponses.filter(
        (response) => response.participantId === participantId
      );
    }
    return this.query<SurveyResponse>(
      'SELECT id, participantId, question, answer FROM survey_responses WHERE participantId = ?',
      [participantId]
    );
  }

  async getSurveyResponsesByGroup(groupId: string): Promise<SurveyResponse[]> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      const participantIds = data.participants
        .filter((participant) => participant.groupId === groupId)
        .map((participant) => participant.id);
      return data.surveyResponses.filter((response) => participantIds.includes(response.participantId));
    }
    return this.query<SurveyResponse>(
      `
        SELECT sr.id, sr.participantId, sr.question, sr.answer
        FROM survey_responses sr
        INNER JOIN participants p ON p.id = sr.participantId
        WHERE p.groupId = ?
      `,
      [groupId]
    );
  }

  async replaceSurveyResponses(
    participantId: string,
    responses: Array<{ question: string; answer: string }>
  ): Promise<void> {
    if (this.useLocalStorageFallback) {
      const data = this.getFallbackData();
      data.surveyResponses = data.surveyResponses.filter(
        (response) => response.participantId !== participantId
      );
      const newResponses = responses
        .filter((response) => response.question.trim() && response.answer.trim())
        .map((response) => ({
          id: this.randomId(),
          participantId,
          question: response.question.trim(),
          answer: response.answer.trim()
        }));
      data.surveyResponses.push(...newResponses);
      this.setFallbackData(data);
      return;
    }

    await this.run('DELETE FROM survey_responses WHERE participantId = ?', [participantId]);
    for (const response of responses) {
      const question = response.question.trim();
      const answer = response.answer.trim();
      if (!question || !answer) {
        continue;
      }
      await this.run(
        'INSERT INTO survey_responses (id, participantId, question, answer) VALUES (?, ?, ?, ?)',
        [this.randomId(), participantId, question, answer]
      );
    }
  }
}

export const sqliteService = new SQLiteService();
