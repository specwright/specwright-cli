# How to Run Ralph Loop for AI PRD Generator

## Prerequisites

1. **Docker Desktop 4.50+** installed and running on your Mac
2. **Your updated SPEC.md** (TypeScript version)
3. **Subscription plan** (or API key)

---

## Quick Start (Automated - Recommended)

The easiest way: use the wrapper script that handles rate limits automatically.

```bash
# 1. Create project and copy all files
mkdir -p ~/projects/aiprd
cd ~/projects/aiprd
# Copy all downloaded files here + your SPEC.md
mv gitignore.txt .gitignore

# 2. Make scripts executable
chmod +x setup.sh ralph-runner-host.sh

# 3. Run initial setup in sandbox (one time)
docker sandbox run claude
# Inside sandbox:
./setup.sh
exit

# 4. Start the auto-retry runner (from Mac terminal)
./ralph-runner-host.sh
```

That's it. The script will:
- Run Claude Code in the Docker sandbox
- Detect rate limits and wait automatically
- Resume when your usage window resets
- Continue until BUILD_COMPLETE

**Check progress anytime:**
```bash
./ralph-runner-host.sh --status
```

**Run specific phase:**
```bash
./ralph-runner-host.sh --phase 1
```

---

## Manual Method (Step by Step)

If you prefer manual control:

### Step 1: Create Project Directory

```bash
mkdir -p ~/projects/aiprd
cd ~/projects/aiprd
```

### Step 2: Copy All Setup Files

Copy these files into `~/projects/aiprd/`:
- `PROMPT.md`
- `PROGRESS.md`
- `CLAUDE.md`
- `BLOCKERS.md`
- `package.json`
- `tsconfig.json`
- `biome.json`
- `vitest.config.ts`
- `.gitignore` (rename from gitignore.txt)
- `README.md`
- `setup.sh`
- `ralph-runner.sh`
- `ralph-runner-host.sh`
- Your `SPEC.md`

### Step 3: Launch Docker Sandbox

```bash
cd ~/projects/aiprd
docker sandbox run claude
```

First run will prompt for authentication. Credentials persist after that.

### Step 4: Run Setup Script (Inside Sandbox)

```bash
chmod +x setup.sh
./setup.sh
```

This will:
- Initialize git
- Install pnpm dependencies
- Create directory structure
- Make initial commit

### Step 5: Install Ralph Loop Plugin

```bash
/plugin marketplace add anthropics/claude-plugins-official
/plugin install ralph-loop@claude-plugins-official
```

### Step 6: Start the Ralph Loop

**For subscription plan (can hit limits and resume):**

```bash
/ralph-loop "Read PROMPT.md, CLAUDE.md, and SPEC.md thoroughly. Work through all tasks in PROMPT.md sequentially. Update PROGRESS.md after each task. Commit after each task with descriptive message. Run pnpm typecheck, pnpm lint, and pnpm test after each task - only mark complete if all pass. Output <promise>BUILD_COMPLETE</promise> when all phases done." --max-iterations 300
```

**To run a single phase at a time:**

```bash
# Phase 1 only
/ralph-loop "Read PROMPT.md and SPEC.md. Complete Phase 1 tasks only. Update PROGRESS.md. Commit after each. Output <promise>PHASE1_COMPLETE</promise> when done." --max-iterations 30 --completion-promise "PHASE1_COMPLETE"
```

### Step 7: Monitor Progress

**While running:**
- Watch git history: `git log --oneline -10`
- Check progress: `cat PROGRESS.md`
- View current files: `ls -la src/`

**If rate limited:**
- Ralph will fail mid-iteration
- Wait for consumption window to reset
- Re-run the same `/ralph-loop` command
- Claude picks up from git history + PROGRESS.md

### Step 8: If Blocked

If Ralph outputs `<promise>BLOCKED</promise>`:
1. Check `BLOCKERS.md` for details
2. Manually fix the issue or adjust PROMPT.md
3. Re-run the loop

### Step 9: Cancel if Needed

```bash
/cancel-ralph
```

---

## Tips

### Adjust Iterations Per Phase
| Phase | Estimated Iterations |
|-------|---------------------|
| 1 (Foundation) | 15-25 |
| 2 (Models) | 20-30 |
| 3 (Templates) | 15-20 |
| 4 (LLM) | 20-30 |
| 5 (Interview) | 30-50 |
| 6 (Generator) | 30-50 |
| 7 (Review) | 30-40 |
| 8 (Collaboration) | 30-40 |
| 9 (Polish) | 20-30 |
| **Total** | **200-300** |

### Resume After Interruption

When resuming, Claude will:
1. Read PROGRESS.md to see completed tasks
2. Check git log for recent commits
3. Continue from first incomplete task

No special command needed - just re-run the same `/ralph-loop` command.

### Add Guardrails

If Ralph keeps making the same mistake, add "signs" to PROMPT.md:

```markdown
## Known Issues - DO NOT:
- Don't use `any` type - use Zod inference instead
- Don't forget to export types from schema files
- Don't skip writing tests
```

### Check Costs (API users)

If you're on API (not subscription), monitor at:
https://console.anthropic.com/usage

---

## Troubleshooting

### "Source path does not exist: ralph-wiggum"
The plugin was renamed. Use `ralph-loop`:
```bash
/plugin install ralph-loop@claude-plugins-official
```

### "jq not found" (Windows/Git Bash)
Install jq first or use WSL. Mac should be fine.

### Sandbox keeps asking for auth
Known issue with git worktrees. Use main directory only.

### Tests failing but code looks right
Check if you need to build first:
```bash
pnpm build
pnpm test
```

---

## Files Checklist

Before starting Ralph, confirm you have:

- [ ] `PROMPT.md` - Build tasks
- [ ] `PROGRESS.md` - Progress tracker
- [ ] `CLAUDE.md` - Project instructions
- [ ] `BLOCKERS.md` - Issue tracker
- [ ] `SPEC.md` - Your product spec (TypeScript version)
- [ ] `package.json` - Dependencies
- [ ] `tsconfig.json` - TypeScript config
- [ ] `biome.json` - Linting config
- [ ] `vitest.config.ts` - Test config
- [ ] `.gitignore` - Git ignore rules
- [ ] `README.md` - Project readme
- [ ] `setup.sh` - Setup script
