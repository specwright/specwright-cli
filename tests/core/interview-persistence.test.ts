import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  type InterviewState,
  createInterviewPersistence,
  listIncompleteInterviews,
  loadInterviewState,
  saveInterviewState,
} from '../../src/core/interview/index.js';

describe('Interview Persistence', () => {
  let testDir: string;

  beforeEach(async () => {
    testDir = join(tmpdir(), `interview-test-${Date.now()}`);
    await mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  const createTestState = (overrides?: Partial<InterviewState>): InterviewState => ({
    templateId: 'test-template',
    currentPhase: 'context',
    currentQuestionIndex: 0,
    answers: [],
    startedAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    completed: false,
    phaseCompletions: {},
    ...overrides,
  });

  describe('createInterviewPersistence', () => {
    describe('save', () => {
      it('should save interview state and return an id', async () => {
        const persistence = createInterviewPersistence(testDir);
        const state = createTestState();

        const id = await persistence.save(state);

        expect(id).toBeTruthy();
        expect(id).toMatch(/^interview-\d+-[a-z0-9]+$/);
      });

      it('should create interviews directory if it does not exist', async () => {
        const persistence = createInterviewPersistence(testDir);
        const state = createTestState();

        await persistence.save(state);

        const files = await readdir(join(testDir, 'interviews'));
        expect(files.length).toBe(1);
      });

      it('should save complete state data', async () => {
        const persistence = createInterviewPersistence(testDir);
        const state = createTestState({
          answers: [
            {
              questionId: 'q1',
              response: 'Answer 1',
              answeredAt: new Date().toISOString(),
              skipped: false,
            },
          ],
          currentPhase: 'problem',
          currentQuestionIndex: 2,
        });

        const id = await persistence.save(state);
        const loaded = await persistence.load(id);

        expect(loaded).not.toBeNull();
        expect(loaded?.currentPhase).toBe('problem');
        expect(loaded?.currentQuestionIndex).toBe(2);
        expect(loaded?.answers.length).toBe(1);
        expect(loaded?.answers[0]?.response).toBe('Answer 1');
      });
    });

    describe('load', () => {
      it('should load saved interview state', async () => {
        const persistence = createInterviewPersistence(testDir);
        const state = createTestState();

        const id = await persistence.save(state);
        const loaded = await persistence.load(id);

        expect(loaded).not.toBeNull();
        expect(loaded?.templateId).toBe(state.templateId);
        expect(loaded?.currentPhase).toBe(state.currentPhase);
      });

      it('should return null for non-existent id', async () => {
        const persistence = createInterviewPersistence(testDir);

        const loaded = await persistence.load('non-existent-id');

        expect(loaded).toBeNull();
      });

      it('should return null for invalid JSON', async () => {
        const persistence = createInterviewPersistence(testDir);
        const interviewsDir = join(testDir, 'interviews');
        await mkdir(interviewsDir, { recursive: true });
        await writeFile(join(interviewsDir, 'bad-data.json'), 'not valid json');

        const loaded = await persistence.load('bad-data');

        expect(loaded).toBeNull();
      });

      it('should return null for invalid schema data', async () => {
        const persistence = createInterviewPersistence(testDir);
        const interviewsDir = join(testDir, 'interviews');
        await mkdir(interviewsDir, { recursive: true });
        await writeFile(
          join(interviewsDir, 'invalid-schema.json'),
          JSON.stringify({ templateId: 123 })
        );

        const loaded = await persistence.load('invalid-schema');

        expect(loaded).toBeNull();
      });
    });

    describe('list', () => {
      it('should return empty array when no interviews exist', async () => {
        const persistence = createInterviewPersistence(testDir);

        const list = await persistence.list();

        expect(list).toEqual([]);
      });

      it('should list all saved interviews', async () => {
        const persistence = createInterviewPersistence(testDir);

        await persistence.save(createTestState({ templateId: 'template-1' }));
        await persistence.save(createTestState({ templateId: 'template-2' }));

        const list = await persistence.list();

        expect(list.length).toBe(2);
      });

      it('should include summary information', async () => {
        const persistence = createInterviewPersistence(testDir);
        const state = createTestState({
          templateId: 'my-template',
          currentPhase: 'problem',
          completed: false,
          answers: [
            {
              questionId: 'q1',
              response: 'Answer',
              answeredAt: new Date().toISOString(),
              skipped: false,
            },
          ],
        });

        await persistence.save(state);

        const list = await persistence.list();

        expect(list[0]?.templateId).toBe('my-template');
        expect(list[0]?.currentPhase).toBe('problem');
        expect(list[0]?.completed).toBe(false);
        expect(list[0]?.answerCount).toBe(1);
      });

      it('should sort by lastActivityAt descending', async () => {
        const persistence = createInterviewPersistence(testDir);

        const older = createTestState({
          templateId: 'older',
          lastActivityAt: '2024-01-01T00:00:00.000Z',
        });
        const newer = createTestState({
          templateId: 'newer',
          lastActivityAt: '2024-12-01T00:00:00.000Z',
        });

        await persistence.save(older);
        await persistence.save(newer);

        const list = await persistence.list();

        expect(list[0]?.templateId).toBe('newer');
        expect(list[1]?.templateId).toBe('older');
      });

      it('should skip non-json files', async () => {
        const persistence = createInterviewPersistence(testDir);
        const interviewsDir = join(testDir, 'interviews');
        await mkdir(interviewsDir, { recursive: true });
        await writeFile(join(interviewsDir, 'readme.txt'), 'Not an interview');

        await persistence.save(createTestState());

        const list = await persistence.list();

        expect(list.length).toBe(1);
      });
    });

    describe('remove', () => {
      it('should remove saved interview', async () => {
        const persistence = createInterviewPersistence(testDir);
        const id = await persistence.save(createTestState());

        const removed = await persistence.remove(id);

        expect(removed).toBe(true);
        expect(await persistence.load(id)).toBeNull();
      });

      it('should return false for non-existent id', async () => {
        const persistence = createInterviewPersistence(testDir);

        const removed = await persistence.remove('non-existent');

        expect(removed).toBe(false);
      });
    });

    describe('getIncomplete', () => {
      it('should return only incomplete interviews', async () => {
        const persistence = createInterviewPersistence(testDir);

        await persistence.save(createTestState({ completed: false, templateId: 'incomplete' }));
        await persistence.save(createTestState({ completed: true, templateId: 'complete' }));

        const incomplete = await persistence.getIncomplete();

        expect(incomplete.length).toBe(1);
        expect(incomplete[0]?.templateId).toBe('incomplete');
      });

      it('should return empty array when all interviews are complete', async () => {
        const persistence = createInterviewPersistence(testDir);

        await persistence.save(createTestState({ completed: true }));

        const incomplete = await persistence.getIncomplete();

        expect(incomplete.length).toBe(0);
      });
    });
  });

  describe('helper functions', () => {
    describe('saveInterviewState', () => {
      it('should save interview state', async () => {
        const state = createTestState();

        const id = await saveInterviewState(testDir, state);

        expect(id).toBeTruthy();
      });
    });

    describe('loadInterviewState', () => {
      it('should load interview state', async () => {
        const state = createTestState();
        const id = await saveInterviewState(testDir, state);

        const loaded = await loadInterviewState(testDir, id);

        expect(loaded).not.toBeNull();
        expect(loaded?.templateId).toBe(state.templateId);
      });
    });

    describe('listIncompleteInterviews', () => {
      it('should list incomplete interviews', async () => {
        const persistence = createInterviewPersistence(testDir);
        await persistence.save(createTestState({ completed: false }));

        const incomplete = await listIncompleteInterviews(testDir);

        expect(incomplete.length).toBe(1);
      });
    });
  });
});
