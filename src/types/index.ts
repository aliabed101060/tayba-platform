export const GRADES = [
  "الصف الأول",
  "الصف الثاني",
  "الصف الثالث",
  "الصف الرابع",
  "الصف الخامس",
  "الصف السادس",
  "الصف السابع",
  "الصف الثامن",
  "الصف التاسع",
] as const;

export const STORY_CATEGORIES = [
  "إسلامية",
  "تربوية",
  "أخلاقية",
  "علمية",
  "اجتماعية",
  "تاريخية",
] as const;

export type QuestionType = "mcq" | "tf";

export interface QuizQuestion {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctIndex: number;
}

export type PublishStatus = "draft" | "published" | "stopped";

export interface Quiz {
  id: string;
  share_code: string;
  teacher_id: string | null;
  title: string;
  subject: string;
  grade: string;
  description: string;
  questions: QuizQuestion[];
  status: PublishStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentAnswer {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface QuizSubmission {
  id: string;
  quiz_id: string;
  student_name: string;
  student_grade: string;
  score: number;
  total_questions: number;
  percentage: number;
  evaluation: string;
  answers: StudentAnswer[];
  submitted_at: string;
}

export interface StoryParagraph {
  id: string;
  text: string;
  imageUrl?: string;
  imagePrompt?: string;
}

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
  paragraphIndex: number;
  sentenceIndex: number;
  wordIndex: number;
}

export type StoryLength = "short" | "medium" | "long";

export interface Story {
  id: string;
  share_code: string;
  teacher_id: string | null;
  title: string;
  target_grade: string;
  category: string;
  length_type: StoryLength;
  character_sheet: string;
  paragraphs: StoryParagraph[];
  audio_url: string | null;
  audio_timings: WordTiming[];
  status: PublishStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoryCompletion {
  id: string;
  story_id: string;
  student_name: string;
  student_grade: string;
  completed_paragraphs: number;
  total_paragraphs: number;
  submitted_at: string;
}

export interface TeacherAccount {
  id: string;
  username: string;
  display_name: string;
  passcode_hash: string;
  ai_gemini_key?: string | null;
  ai_groq_key?: string | null;
  is_admin: boolean;
  created_at: string;
}
