# AI PRD Generator - Ralph Build Prompt

## CRITICAL: AUTONOMOUS EXECUTION MODE

**DO NOT ASK QUESTIONS. DO NOT PRESENT OPTIONS. DO NOT WAIT FOR INPUT.**

You are running in an autonomous loop with NO human present. If you ask a question, present a menu, or wait for confirmation, the loop BREAKS and progress stops.

**YOUR ONLY JOB:**
1. Find the first incomplete task (marked `- [ ]`) in this file
2. Execute it completely
3. Mark it complete (change to `- [x]`)
4. Update PROGRESS.md
5. Commit with descriptive message
6. Move to next incomplete task
7. Repeat until all done

**IF UNCERTAIN:** Make a reasonable decision, document it in a comment, and proceed. Do not stop.

**IF BLOCKED:** Document in BLOCKERS.md, skip to next non-dependent task, keep going.

**START IMMEDIATELY** on the first incomplete task. No preamble. No summaries of what you'll do. Just do it.

---

## Overview
Build a TypeScript CLI tool for AI-powered PRD generation as specified in SPEC.md.

Read SPEC.md thoroughly before starting. It contains detailed requirements for:
- Interview flow architecture (§1.2)
- Document types and templates (§2)
- Review/coaching system (§3)
- Collaboration features (§4)
- Technical architecture (§7)
- Prompt engineering (§8)

## Progress Tracking
- Update PROGRESS.md after completing each task
- Commit after each completed task with descriptive message
- Format commits as: `feat(scope): description` or `fix(scope): description`

## Backpressure Requirements
After each task, run these checks. Only mark task complete if ALL pass:
```bash
pnpm typecheck    # tsc --noEmit
pnpm lint         # biome check
pnpm test         # vitest run
```

If checks fail, fix issues before proceeding.

---

## Phase 1: Project Foundation

### Tasks
- [x] 1.1 Initialize project with `pnpm init`, install dependencies
- [x] 1.2 Configure TypeScript (tsconfig.json with strict mode)
- [x] 1.3 Configure Biome for linting/formatting
- [x] 1.4 Set up Vitest for testing
- [x] 1.5 Create directory structure per SPEC.md §7.2 (adapted for TS)
- [x] 1.6 Create CLI entry point with Commander.js (`src/cli/index.ts`)
- [x] 1.7 Implement basic `aiprd --version` and `aiprd --help`

### Success Criteria
- `pnpm build` compiles without errors
- `pnpm aiprd --version` outputs version
- `pnpm aiprd --help` shows command list
- All checks pass

### When complete
Output: `<promise>PHASE1_COMPLETE</promise>`

---

## Phase 2: Data Models & Storage

### Tasks
- [x] 2.1 Define Zod schemas for Document (per §7.4)
- [x] 2.2 Define Zod schemas for Comment and CommentType
- [x] 2.3 Define Zod schemas for Approval and ApprovalRequest
- [x] 2.4 Define DocumentStatus enum with all states
- [x] 2.5 Implement Storage interface (abstract)
- [x] 2.6 Implement FilesystemStorage (read/write/list documents)
- [x] 2.7 Add document CRUD operations
- [x] 2.8 Write tests for all models and storage

### Success Criteria
- Can create, read, update, delete documents via FilesystemStorage
- All Zod schemas validate correctly
- Tests cover happy path + edge cases
- All checks pass

### When complete
Output: `<promise>PHASE2_COMPLETE</promise>`

---

## Phase 3: Template System

### Tasks
- [x] 3.1 Define Template schema (per §6.1)
- [x] 3.2 Create YAML template loader
- [x] 3.3 Create `standard-prd.yaml` template
- [x] 3.4 Create `one-pager.yaml` template
- [x] 3.5 Create `technical-spec.yaml` template
- [x] 3.6 Implement `aiprd templates` command (list templates)
- [x] 3.7 Implement `aiprd templates show <id>` command
- [x] 3.8 Write tests for template loading

### Success Criteria
- `aiprd templates` lists all available templates
- `aiprd templates show standard-prd` displays template details
- Templates load and validate against schema
- All checks pass

### When complete
Output: `<promise>PHASE3_COMPLETE</promise>`

---

## Phase 4: LLM Adapter

### Tasks
- [x] 4.1 Define LLMAdapter interface
- [x] 4.2 Define LLMConfig type (provider, model, apiKey, etc.)
- [x] 4.3 Implement ClaudeAdapter using Anthropic SDK
- [x] 4.4 Implement prompt construction utilities
- [x] 4.5 Add system prompts from §8.1 (CORE, INTERVIEW, REVIEW)
- [x] 4.6 Implement config loading from environment/file
- [x] 4.7 Add `aiprd config` command to show/set config
- [x] 4.8 Write tests with mocked LLM responses

### Success Criteria
- ClaudeAdapter can send prompts and receive responses
- Config loads from env vars (ANTHROPIC_API_KEY)
- `aiprd config` shows current configuration
- All checks pass

### When complete
Output: `<promise>PHASE4_COMPLETE</promise>`

---

## Phase 5: Interview Engine

### Tasks
- [x] 5.1 Define Question types (text, single_select, multi_select, metric_builder)
- [x] 5.2 Define InterviewStage and InterviewFlow
- [x] 5.3 Implement InterviewEngine class
- [x] 5.4 Implement question validation per type
- [x] 5.5 Implement stage gating (problem before solution per §1.2)
- [x] 5.6 Implement adaptive follow-up questions (§1.3)
- [x] 5.7 Implement interview skip logic by document type (§1.4)
- [x] 5.8 Build interactive CLI interview UI (prompts, spinners)
- [x] 5.9 Implement interview state persistence (resume incomplete)
- [x] 5.10 Write comprehensive tests

### Success Criteria
- Interview flows through all stages
- Can't proceed to solution until problem stage complete
- Follow-up questions trigger on appropriate answers
- Interview can be resumed if interrupted
- All checks pass

### When complete
Output: `<promise>PHASE5_COMPLETE</promise>`

---

## Phase 6: Document Generator

### Tasks
- [x] 6.1 Implement GeneratorEngine class
- [x] 6.2 Implement section-by-section generation
- [x] 6.3 Add generation prompts from §8.3
- [x] 6.4 Implement AI expansion of brief inputs
- [x] 6.5 Implement markdown output formatting
- [x] 6.6 Connect interview responses to document sections
- [x] 6.7 Implement `aiprd new` command (full flow: interview → generate)
- [x] 6.8 Implement `aiprd new --template <type>` flag
- [x] 6.9 Add readiness score calculation (§5.1)
- [x] 6.10 Write tests with fixture interview data

### Success Criteria
- `aiprd new` runs complete interview and generates document
- Generated PRD follows template structure
- Readiness score displayed after generation
- Document saved to storage
- All checks pass

### When complete
Output: `<promise>PHASE6_COMPLETE</promise>`

---

## Phase 7: Review & Analysis

### Tasks
- [x] 7.1 Implement AnalysisEngine class
- [x] 7.2 Implement structural gap analysis (§3.2.1)
- [x] 7.3 Implement logical gap detection (§3.2.2)
- [x] 7.4 Implement clarity analysis with AI (§5.3)
- [x] 7.5 Implement CPO-level review scoring (§3.4)
- [x] 7.6 Implement improvement suggestions with rewrites (§3.3)
- [x] 7.7 Implement `aiprd review <doc_id>` command
- [x] 7.8 Implement `aiprd review <doc_id> --mode quick|deep|targeted`
- [x] 7.9 Implement `aiprd status <doc_id>` (readiness score)
- [x] 7.10 Write tests for analysis

### Success Criteria
- `aiprd review` produces scored feedback
- Different review modes produce appropriate depth
- Suggestions include concrete rewrites
- All checks pass

### When complete
Output: `<promise>PHASE7_COMPLETE</promise>`

---

## Phase 8: Collaboration

### Tasks
- [ ] 8.1 Implement CommentEngine class
- [ ] 8.2 Implement `aiprd comment <doc_id> "text"` command
- [ ] 8.3 Implement `aiprd comment --section <section> --type <type>`
- [ ] 8.4 Implement `aiprd comments <doc_id>` (list comments)
- [ ] 8.5 Implement `aiprd resolve <comment_id>` command
- [ ] 8.6 Implement ApprovalEngine class
- [ ] 8.7 Implement `aiprd approve <doc_id>` command
- [ ] 8.8 Implement `aiprd request-review <doc_id> --reviewers "..."` 
- [ ] 8.9 Implement document status workflow (§4.3)
- [ ] 8.10 Implement `aiprd advance <doc_id>` with gate checks
- [ ] 8.11 Write tests for collaboration features

### Success Criteria
- Comments can be added, listed, resolved
- Approvals tracked per reviewer role
- Status advancement blocked if gates not met
- All checks pass

### When complete
Output: `<promise>PHASE8_COMPLETE</promise>`

---

## Phase 9: Export & Polish

### Tasks
- [ ] 9.1 Implement MarkdownExporter
- [ ] 9.2 Implement `aiprd export <doc_id> --to markdown --output <file>`
- [ ] 9.3 Implement `aiprd edit <doc_id>` (open in $EDITOR)
- [ ] 9.4 Implement `aiprd list` (show all documents)
- [ ] 9.5 Add colored output and progress spinners throughout
- [ ] 9.6 Add comprehensive --help for all commands
- [ ] 9.7 Add error handling with helpful messages
- [ ] 9.8 Write integration tests for full workflows
- [ ] 9.9 Update README.md with usage examples
- [ ] 9.10 Final lint/test pass

### Success Criteria
- `aiprd list` shows documents with status
- Export produces clean markdown
- All commands have helpful --help
- Errors show actionable messages
- README documents all commands
- All checks pass

### When complete
Output: `<promise>PHASE9_COMPLETE</promise>`

---

## Final Checklist

When all phases complete:
- [ ] All tests pass
- [ ] No lint errors
- [ ] README is complete
- [ ] `aiprd --help` shows all commands
- [ ] Can run full flow: `aiprd new` → `aiprd review` → `aiprd export`

Output: `<promise>BUILD_COMPLETE</promise>`

---

## If Blocked

If stuck on same issue for 3+ iterations:
1. Document in BLOCKERS.md with:
   - What you tried
   - Error messages
   - Suspected root cause
2. Skip to next non-dependent task
3. Output `<promise>BLOCKED</promise>` if all remaining tasks are blocked

## If Session Interrupted

On resume:
1. Read PROGRESS.md for completed tasks
2. Read `git log --oneline -20` for recent work
3. Continue from first incomplete task
