export interface Word {
  word: string; // The English word or phrase, e.g. "barbecue", "get up"
  chinese: string; // Chinese translation, e.g. "烤肉"
  category: string; // Category, e.g. "食物与饮料"
  syllables?: string[]; // Optional pre-defined syllables
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface UserProgress {
  nickname: string;
  targetDays: number;
  currentDay: number;
  startDate: string; // ISO date string
  completedDates: string[]; // Array of YYYY-MM-DD
  // Settings
  difficulty: Difficulty;
  // Word state: word -> learning state
  wordStates: Record<string, WordState>;
}

export interface WordState {
  learned: boolean;
  lastLearnedDate?: string;
  errorCount: number;
  efactor: number; // E-factor for Ebbinghaus
  interval: number; // Interval in days
  nextReviewDate?: string; // YYYY-MM-DD
}

export interface WrongWord {
  word: string;
  chinese: string;
  category: string;
  errorCount: number;
}
