export interface Program {
  id: string;
  name: string;
  createdAt: string;
}

export interface Group {
  id: string;
  programId: string;
  name: string;
}

export interface Participant {
  id: string;
  groupId: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  notes?: string;
}

export interface SurveyResponse {
  id: string;
  participantId: string;
  question: string;
  answer: string;
}

export interface ParticipantFormInput {
  name: string;
  age: number;
  gender: string;
  phone: string;
  notes?: string;
}
