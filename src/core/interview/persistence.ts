import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type InterviewState, InterviewStateSchema } from './types.js';

export type InterviewPersistence = {
  save(state: InterviewState): Promise<string>;
  load(id: string): Promise<InterviewState | null>;
  list(): Promise<InterviewStateSummary[]>;
  remove(id: string): Promise<boolean>;
  getIncomplete(): Promise<InterviewStateSummary[]>;
};

export type InterviewStateSummary = {
  id: string;
  templateId: string;
  currentPhase: string;
  startedAt: string;
  lastActivityAt: string;
  completed: boolean;
  answerCount: number;
};

function generateId(): string {
  return `interview-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createInterviewPersistence(basePath: string): InterviewPersistence {
  const interviewsDir = join(basePath, 'interviews');

  async function ensureDir(): Promise<void> {
    await mkdir(interviewsDir, { recursive: true });
  }

  async function save(state: InterviewState): Promise<string> {
    await ensureDir();

    const id = generateId();
    const filePath = join(interviewsDir, `${id}.json`);

    const data = {
      id,
      ...state,
    };

    await writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return id;
  }

  async function load(id: string): Promise<InterviewState | null> {
    try {
      const filePath = join(interviewsDir, `${id}.json`);
      const content = await readFile(filePath, 'utf-8');
      const data = JSON.parse(content) as Record<string, unknown>;

      const { id: _id, ...stateData } = data;
      const result = InterviewStateSchema.safeParse(stateData);

      if (!result.success) {
        return null;
      }

      return result.data;
    } catch {
      return null;
    }
  }

  async function list(): Promise<InterviewStateSummary[]> {
    try {
      await ensureDir();
      const files = await readdir(interviewsDir);
      const summaries: InterviewStateSummary[] = [];

      for (const file of files) {
        if (!file.endsWith('.json')) continue;

        try {
          const filePath = join(interviewsDir, file);
          const content = await readFile(filePath, 'utf-8');
          const data = JSON.parse(content) as Record<string, unknown>;

          const id = file.replace('.json', '');

          const answers = data.answers;
          summaries.push({
            id,
            templateId: String(data.templateId ?? ''),
            currentPhase: String(data.currentPhase ?? ''),
            startedAt: String(data.startedAt ?? ''),
            lastActivityAt: String(data.lastActivityAt ?? ''),
            completed: Boolean(data.completed),
            answerCount: Array.isArray(answers) ? answers.length : 0,
          });
        } catch {
          // Skip invalid files
        }
      }

      return summaries.sort(
        (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
      );
    } catch {
      return [];
    }
  }

  async function remove(id: string): Promise<boolean> {
    try {
      const filePath = join(interviewsDir, `${id}.json`);
      await unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async function getIncomplete(): Promise<InterviewStateSummary[]> {
    const all = await list();
    return all.filter((s) => !s.completed);
  }

  return {
    save,
    load,
    list,
    remove,
    getIncomplete,
  };
}

export async function saveInterviewState(basePath: string, state: InterviewState): Promise<string> {
  const persistence = createInterviewPersistence(basePath);
  return persistence.save(state);
}

export async function loadInterviewState(
  basePath: string,
  id: string
): Promise<InterviewState | null> {
  const persistence = createInterviewPersistence(basePath);
  return persistence.load(id);
}

export async function listIncompleteInterviews(basePath: string): Promise<InterviewStateSummary[]> {
  const persistence = createInterviewPersistence(basePath);
  return persistence.getIncomplete();
}
