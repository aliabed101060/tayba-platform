import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import {
  Quiz,
  QuizSubmission,
  Story,
  StoryCompletion,
  TeacherAccount,
} from "@/types";
import { hashPasscode } from "./auth";

interface LocalDatabase {
  teachers: TeacherAccount[];
  quizzes: Quiz[];
  quiz_submissions: QuizSubmission[];
  stories: Story[];
  story_completions: StoryCompletion[];
}

const LOCAL_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_DB_PATH = path.join(LOCAL_DIR, "db.json");
const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

let supabaseInstance: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (!supabaseInstance) {
    supabaseInstance = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
  }
  return supabaseInstance;
}

function readLocalDb(): LocalDatabase {
  if (!fs.existsSync(LOCAL_DIR)) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const defaultPass = process.env.TEACHER_PASSCODE || "1234";
    const initial: LocalDatabase = {
      teachers: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          username: "admin",
          display_name: "المعلم المشرف",
          passcode_hash: hashPasscode(defaultPass),
          ai_gemini_key: null,
          ai_groq_key: null,
          is_admin: true,
          created_at: new Date().toISOString(),
        },
      ],
      quizzes: [],
      quiz_submissions: [],
      stories: [],
      story_completions: [],
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
  return JSON.parse(raw) as LocalDatabase;
}

function writeLocalDb(data: LocalDatabase): void {
  if (!fs.existsSync(LOCAL_DIR)) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

// ============================================================================
// Teachers
// ============================================================================

export async function authenticateTeacher(
  passcode: string,
  username?: string
): Promise<TeacherAccount | null> {
  const hash = hashPasscode(passcode);
  const envPass = process.env.TEACHER_PASSCODE || "1234";

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    let query = sb.from("teachers").select("*").eq("passcode_hash", hash);
    if (username && username.trim()) {
      query = query.eq("username", username.trim());
    }
    const { data } = await query.limit(1);
    if (data && data.length > 0) {
      return data[0] as TeacherAccount;
    }

    // Bootstrap default admin teacher if teachers table is empty and passcode matches env
    const { count } = await sb
      .from("teachers")
      .select("*", { count: "exact", head: true });
    if ((count === 0 || count === null) && passcode.trim() === envPass) {
      const { data: inserted } = await sb
        .from("teachers")
        .insert({
          username: "admin",
          display_name: "المعلم المشرف",
          passcode_hash: hashPasscode(envPass),
          is_admin: true,
        })
        .select("*")
        .single();
      return (inserted as TeacherAccount) || null;
    }
    return null;
  }

  const db = readLocalDb();
  const match = db.teachers.find((t) => {
    const passMatch = t.passcode_hash === hash;
    const userMatch = username && username.trim() ? t.username === username.trim() : true;
    return passMatch && userMatch;
  });
  return match || null;
}

export async function getTeacherById(id: string): Promise<TeacherAccount | null> {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("teachers")
      .select("*")
      .eq("id", id)
      .single();
    return (data as TeacherAccount) || null;
  }
  const db = readLocalDb();
  return db.teachers.find((t) => t.id === id) || null;
}

export async function updateTeacherAiKeys(
  teacherId: string,
  keys: { ai_gemini_key?: string | null; ai_groq_key?: string | null }
): Promise<void> {
  if (isSupabaseConfigured()) {
    await getSupabase().from("teachers").update(keys).eq("id", teacherId);
    return;
  }
  const db = readLocalDb();
  const idx = db.teachers.findIndex((t) => t.id === teacherId);
  if (idx !== -1) {
    db.teachers[idx] = { ...db.teachers[idx], ...keys };
    writeLocalDb(db);
  }
}

// ============================================================================
// Quizzes
// ============================================================================

export async function listQuizzes(teacherId?: string): Promise<Quiz[]> {
  if (isSupabaseConfigured()) {
    let query = getSupabase()
      .from("quizzes")
      .select("*")
      .order("created_at", { ascending: false });
    if (teacherId) {
      query = query.eq("teacher_id", teacherId);
    }
    const { data } = await query;
    return (data as Quiz[]) || [];
  }
  const db = readLocalDb();
  return db.quizzes
    .filter((q) => (!teacherId ? true : q.teacher_id === teacherId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getQuizById(id: string): Promise<Quiz | null> {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("quizzes")
      .select("*")
      .eq("id", id)
      .single();
    return (data as Quiz) || null;
  }
  const db = readLocalDb();
  return db.quizzes.find((q) => q.id === id) || null;
}

export async function getQuizByShareCode(shareCode: string): Promise<Quiz | null> {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("quizzes")
      .select("*")
      .eq("share_code", shareCode)
      .single();
    return (data as Quiz) || null;
  }
  const db = readLocalDb();
  return db.quizzes.find((q) => q.share_code === shareCode) || null;
}

export async function saveQuiz(
  input: Omit<Quiz, "id" | "share_code" | "created_at" | "updated_at"> & {
    id?: string;
    share_code?: string;
  }
): Promise<Quiz> {
  const now = new Date().toISOString();
  const isPublishing = input.status === "published";

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    if (input.id) {
      const existing = await getQuizById(input.id);
      const { data, error } = await sb
        .from("quizzes")
        .update({
          title: input.title,
          subject: input.subject,
          grade: input.grade,
          description: input.description,
          questions: input.questions,
          status: input.status,
          published_at:
            isPublishing && !existing?.published_at
              ? now
              : existing?.published_at || (isPublishing ? now : null),
          updated_at: now,
        })
        .eq("id", input.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Quiz;
    }

    const { data, error } = await sb
      .from("quizzes")
      .insert({
        share_code: input.share_code || `q_${nanoid(6)}`,
        teacher_id: input.teacher_id,
        title: input.title,
        subject: input.subject,
        grade: input.grade,
        description: input.description,
        questions: input.questions,
        status: input.status,
        published_at: isPublishing ? now : null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as Quiz;
  }

  const db = readLocalDb();
  if (input.id) {
    const idx = db.quizzes.findIndex((q) => q.id === input.id);
    if (idx !== -1) {
      const existing = db.quizzes[idx];
      const updated: Quiz = {
        ...existing,
        title: input.title,
        subject: input.subject,
        grade: input.grade,
        description: input.description,
        questions: input.questions,
        status: input.status,
        published_at:
          isPublishing && !existing.published_at
            ? now
            : existing.published_at || (isPublishing ? now : null),
        updated_at: now,
      };
      db.quizzes[idx] = updated;
      writeLocalDb(db);
      return updated;
    }
  }

  const created: Quiz = {
    id: crypto.randomUUID(),
    share_code: input.share_code || `q_${nanoid(6)}`,
    teacher_id: input.teacher_id,
    title: input.title,
    subject: input.subject,
    grade: input.grade,
    description: input.description,
    questions: input.questions,
    status: input.status,
    published_at: isPublishing ? now : null,
    created_at: now,
    updated_at: now,
  };
  db.quizzes.push(created);
  writeLocalDb(db);
  return created;
}

export async function updateQuizStatus(
  id: string,
  status: Quiz["status"]
): Promise<Quiz | null> {
  const existing = await getQuizById(id);
  if (!existing) return null;
  return saveQuiz({ ...existing, status });
}

export async function deleteQuiz(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    await getSupabase().from("quizzes").delete().eq("id", id);
    return;
  }
  const db = readLocalDb();
  db.quizzes = db.quizzes.filter((q) => q.id !== id);
  db.quiz_submissions = db.quiz_submissions.filter((s) => s.quiz_id !== id);
  writeLocalDb(db);
}

// ============================================================================
// Quiz Submissions
// ============================================================================

export async function listQuizSubmissions(quizId?: string): Promise<QuizSubmission[]> {
  if (isSupabaseConfigured()) {
    let query = getSupabase()
      .from("quiz_submissions")
      .select("*")
      .order("submitted_at", { ascending: false });
    if (quizId) {
      query = query.eq("quiz_id", quizId);
    }
    const { data } = await query;
    return (data as QuizSubmission[]) || [];
  }
  const db = readLocalDb();
  return db.quiz_submissions
    .filter((s) => (!quizId ? true : s.quiz_id === quizId))
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
}

export async function createQuizSubmission(
  input: Omit<QuizSubmission, "id" | "submitted_at">
): Promise<QuizSubmission> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("quiz_submissions")
      .insert(input)
      .select("*")
      .single();
    if (error) throw error;
    return data as QuizSubmission;
  }
  const db = readLocalDb();
  const created: QuizSubmission = {
    ...input,
    id: crypto.randomUUID(),
    submitted_at: new Date().toISOString(),
  };
  db.quiz_submissions.push(created);
  writeLocalDb(db);
  return created;
}

// ============================================================================
// Stories
// ============================================================================

export async function listStories(teacherId?: string): Promise<Story[]> {
  if (isSupabaseConfigured()) {
    let query = getSupabase()
      .from("stories")
      .select("*")
      .order("created_at", { ascending: false });
    if (teacherId) {
      query = query.eq("teacher_id", teacherId);
    }
    const { data } = await query;
    return (data as Story[]) || [];
  }
  const db = readLocalDb();
  return db.stories
    .filter((s) => (!teacherId ? true : s.teacher_id === teacherId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getStoryById(id: string): Promise<Story | null> {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("stories")
      .select("*")
      .eq("id", id)
      .single();
    return (data as Story) || null;
  }
  const db = readLocalDb();
  return db.stories.find((s) => s.id === id) || null;
}

export async function getStoryByShareCode(shareCode: string): Promise<Story | null> {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("stories")
      .select("*")
      .eq("share_code", shareCode)
      .single();
    return (data as Story) || null;
  }
  const db = readLocalDb();
  return db.stories.find((s) => s.share_code === shareCode) || null;
}

export async function saveStory(
  input: Omit<Story, "id" | "share_code" | "created_at" | "updated_at"> & {
    id?: string;
    share_code?: string;
  }
): Promise<Story> {
  const now = new Date().toISOString();
  const isPublishing = input.status === "published";

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    if (input.id) {
      const existing = await getStoryById(input.id);
      const { data, error } = await sb
        .from("stories")
        .update({
          title: input.title,
          target_grade: input.target_grade,
          category: input.category,
          length_type: input.length_type,
          character_sheet: input.character_sheet,
          paragraphs: input.paragraphs,
          audio_url: input.audio_url,
          audio_timings: input.audio_timings,
          status: input.status,
          published_at:
            isPublishing && !existing?.published_at
              ? now
              : existing?.published_at || (isPublishing ? now : null),
          updated_at: now,
        })
        .eq("id", input.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Story;
    }

    const { data, error } = await sb
      .from("stories")
      .insert({
        share_code: input.share_code || `s_${nanoid(6)}`,
        teacher_id: input.teacher_id,
        title: input.title,
        target_grade: input.target_grade,
        category: input.category,
        length_type: input.length_type,
        character_sheet: input.character_sheet,
        paragraphs: input.paragraphs,
        audio_url: input.audio_url,
        audio_timings: input.audio_timings,
        status: input.status,
        published_at: isPublishing ? now : null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as Story;
  }

  const db = readLocalDb();
  if (input.id) {
    const idx = db.stories.findIndex((s) => s.id === input.id);
    if (idx !== -1) {
      const existing = db.stories[idx];
      const updated: Story = {
        ...existing,
        title: input.title,
        target_grade: input.target_grade,
        category: input.category,
        length_type: input.length_type,
        character_sheet: input.character_sheet,
        paragraphs: input.paragraphs,
        audio_url: input.audio_url,
        audio_timings: input.audio_timings,
        status: input.status,
        published_at:
          isPublishing && !existing.published_at
            ? now
            : existing.published_at || (isPublishing ? now : null),
        updated_at: now,
      };
      db.stories[idx] = updated;
      writeLocalDb(db);
      return updated;
    }
  }

  const created: Story = {
    id: crypto.randomUUID(),
    share_code: input.share_code || `s_${nanoid(6)}`,
    teacher_id: input.teacher_id,
    title: input.title,
    target_grade: input.target_grade,
    category: input.category,
    length_type: input.length_type,
    character_sheet: input.character_sheet,
    paragraphs: input.paragraphs,
    audio_url: input.audio_url,
    audio_timings: input.audio_timings,
    status: input.status,
    published_at: isPublishing ? now : null,
    created_at: now,
    updated_at: now,
  };
  db.stories.push(created);
  writeLocalDb(db);
  return created;
}

export async function updateStoryStatus(
  id: string,
  status: Story["status"]
): Promise<Story | null> {
  const existing = await getStoryById(id);
  if (!existing) return null;
  return saveStory({ ...existing, status });
}

export async function deleteStory(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    await getSupabase().from("stories").delete().eq("id", id);
    return;
  }
  const db = readLocalDb();
  db.stories = db.stories.filter((s) => s.id !== id);
  db.story_completions = db.story_completions.filter((c) => c.story_id !== id);
  writeLocalDb(db);
}

// ============================================================================
// Story Completions
// ============================================================================

export async function listStoryCompletions(storyId?: string): Promise<StoryCompletion[]> {
  if (isSupabaseConfigured()) {
    let query = getSupabase()
      .from("story_completions")
      .select("*")
      .order("submitted_at", { ascending: false });
    if (storyId) {
      query = query.eq("story_id", storyId);
    }
    const { data } = await query;
    return (data as StoryCompletion[]) || [];
  }
  const db = readLocalDb();
  return db.story_completions
    .filter((c) => (!storyId ? true : c.story_id === storyId))
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
}

export async function createStoryCompletion(
  input: Omit<StoryCompletion, "id" | "submitted_at">
): Promise<StoryCompletion> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("story_completions")
      .insert(input)
      .select("*")
      .single();
    if (error) throw error;
    return data as StoryCompletion;
  }
  const db = readLocalDb();
  const created: StoryCompletion = {
    ...input,
    id: crypto.randomUUID(),
    submitted_at: new Date().toISOString(),
  };
  db.story_completions.push(created);
  writeLocalDb(db);
  return created;
}

// ============================================================================
// Media Storage (Audio & Story Images)
// ============================================================================

export async function saveMediaFile(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { error } = await sb.storage
      .from("story-media")
      .upload(filename, buffer, { contentType, upsert: true });
    if (error) throw error;
    const { data } = sb.storage.from("story-media").getPublicUrl(filename);
    return data.publicUrl;
  }

  if (!fs.existsSync(LOCAL_UPLOAD_DIR)) {
    fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  }
  const filePath = path.join(LOCAL_UPLOAD_DIR, filename);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${filename}`;
}
