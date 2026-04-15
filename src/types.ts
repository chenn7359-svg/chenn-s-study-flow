export type TaskType = 'fixed' | 'adhoc';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  type: TaskType;
  createdAt: number;
  date?: string; // YYYY-MM-DD for fixed tasks
}

export interface DiarySnippet {
  id: string;
  content: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
}

export interface DayMood {
  date: string;
  mood: string;
}

export interface Thought {
  id: string;
  content: string;
  timestamp: number;
}

export interface AppData {
  tasks: Task[];
  diary: DiarySnippet[];
  thoughts: Thought[];
  moods: DayMood[];
  fixedTaskTemplates: string[];
  lastResetDate: string; // YYYY-MM-DD
}
