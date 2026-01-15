# CLAUDE.md - AI PRD Generator Project

## Project Overview

This is a TypeScript CLI tool for AI-powered PRD (Product Requirements Document) generation. It helps product managers create high-quality PRDs through guided interviews and AI assistance.

## Key Documents

- **SPEC.md** - Full product specification (~3300 lines). READ THIS FIRST.
- **PROMPT.md** - Build tasks organized by phase. Follow sequentially.
- **PROGRESS.md** - Track completed tasks. Update after each task.
- **BLOCKERS.md** - Document issues if stuck (create if needed).

## Tech Stack

| Purpose | Tool |
|---------|------|
| Runtime | Node.js 20+ |
| Language | TypeScript 5.x (strict mode) |
| Package Manager | pnpm |
| CLI Framework | Commander.js |
| Validation | Zod |
| Testing | Vitest |
| Linting/Formatting | Biome |
| LLM | Anthropic Claude API |
| Interactive Prompts | @inquirer/prompts |
| Terminal Styling | chalk, ora |

## Directory Structure

```
aiprd/
├── src/
│   ├── cli/
│   │   ├── index.ts           # Entry point, Commander setup
│   │   └── commands/          # Command implementations
│   │       ├── new.ts
│   │       ├── review.ts
│   │       ├── comment.ts
│   │       ├── approve.ts
│   │       ├── export.ts
│   │       ├── templates.ts
│   │       ├── config.ts
│   │       ├── list.ts
│   │       └── fleet.ts         # Fleet & Portfolio commands
│   ├── core/
│   │   ├── interview/
│   │   │   ├── engine.ts      # Interview flow logic
│   │   │   ├── questions.ts   # Question types
│   │   │   └── validation.ts  # Answer validation
│   │   ├── generator/
│   │   │   ├── engine.ts      # Document generation
│   │   │   ├── sections.ts    # Section generators
│   │   │   └── prompts.ts     # Generation prompts
│   │   ├── analysis/
│   │   │   ├── engine.ts      # Analysis orchestration
│   │   │   ├── readiness.ts   # Readiness scoring
│   │   │   ├── clarity.ts     # Clarity analysis
│   │   │   └── gaps.ts        # Gap detection
│   │   ├── collaboration/
│   │   │   ├── comments.ts    # Comment system
│   │   │   ├── approvals.ts   # Approval workflow
│   │   │   └── status.ts      # Document states
│   │   ├── fleet/
│   │   │   └── engine.ts      # Fleet analytics engine
│   │   ├── scoring/
│   │   │   └── scorers.ts     # ICE, RICE, WSJF scorers
│   │   └── llm/
│   │       ├── adapter.ts     # LLM interface
│   │       ├── claude.ts      # Claude implementation
│   │       └── prompts/       # System prompts
│   │           ├── system.ts
│   │           ├── interview.ts
│   │           ├── generation.ts
│   │           └── review.ts
│   ├── models/
│   │   ├── document.ts        # Document schema
│   │   ├── comment.ts         # Comment schema
│   │   ├── approval.ts        # Approval schema
│   │   ├── template.ts        # Template schema
│   │   └── portfolio.ts       # Portfolio & scoring schemas
│   ├── storage/
│   │   ├── interface.ts       # Storage interface
│   │   └── filesystem.ts      # Local file storage
│   ├── exporters/
│   │   └── markdown.ts        # Markdown export
│   └── utils/
│       ├── config.ts          # Config loading
│       └── ui.ts              # Terminal UI helpers
├── templates/                  # YAML templates
│   ├── standard-prd.yaml
│   ├── one-pager.yaml
│   └── technical-spec.yaml
├── tests/
│   ├── models/
│   ├── core/
│   ├── storage/
│   └── fixtures/
├── package.json
├── tsconfig.json
├── biome.json
└── vitest.config.ts
```

## Commands to Implement

```bash
# Document creation
aiprd new                              # Start interactive new document
aiprd new --template one-pager         # Use specific template

# Document management
aiprd list                             # List all documents
aiprd edit <doc_id>                    # Open in editor

# Review & analysis
aiprd review <doc_id>                  # AI review
aiprd review <doc_id> --mode deep      # Deep review
aiprd status <doc_id>                  # Show readiness score

# Collaboration
aiprd comment <doc_id> "text"          # Add comment
aiprd comments <doc_id>                # List comments
aiprd resolve <comment_id>             # Resolve comment
aiprd approve <doc_id>                 # Add approval
aiprd request-review <doc_id>          # Request reviews
aiprd advance <doc_id>                 # Move to next status

# Templates
aiprd templates                        # List templates
aiprd templates show <id>              # Show template details

# Export
aiprd export <doc_id> --to markdown    # Export to markdown

# Configuration
aiprd config                           # Show config
aiprd config set <key> <value>         # Set config value

# Fleet Management (Portfolio-Scale Analytics)
aiprd fleet status                     # Portfolio health dashboard
aiprd fleet themes                     # Auto-cluster PRDs into themes
aiprd fleet duplicates                 # Detect potential duplicate PRDs
aiprd fleet dependencies               # Show dependency graph
aiprd fleet stale                      # Find PRDs needing attention

# Fleet Operations
aiprd fleet score -f <ice|rice|wsjf>   # Score PRDs using framework
aiprd fleet rank                       # Generate AI-ranked backlog
aiprd fleet prune                      # Archive stale PRDs
aiprd fleet merge <prd1> <prd2>        # Merge duplicate PRDs
aiprd fleet align --okrs <json>        # Score against OKRs

# Fleet AI
aiprd fleet ask "<query>"              # Natural language portfolio queries

# Portfolio Organization
aiprd portfolio create <name>          # Create portfolio
aiprd portfolio add <portfolio> <doc>  # Add doc to portfolio
aiprd portfolio list                   # List portfolios
```

## Coding Standards

### TypeScript
- Use strict mode (`"strict": true`)
- Prefer `type` over `interface` for data shapes
- Use Zod for runtime validation
- Export types alongside schemas: `export type Document = z.infer<typeof DocumentSchema>`

### File Organization
- One concept per file
- Index files for re-exports
- Co-locate tests with source (`*.test.ts`)

### Error Handling
- Use custom error classes extending Error
- Include actionable error messages
- Never swallow errors silently

### Testing
- Test file naming: `*.test.ts`
- Use descriptive test names: `it('should reject invalid document status')`
- Mock external dependencies (LLM, filesystem for unit tests)
- Integration tests can use real filesystem in temp directories

## Commit Convention

Format: `type(scope): description`

Types:
- `feat` - New feature
- `fix` - Bug fix
- `refactor` - Code change without feature/fix
- `test` - Adding tests
- `docs` - Documentation
- `chore` - Tooling, deps, config

Examples:
- `feat(cli): add aiprd new command`
- `fix(storage): handle missing directory`
- `test(models): add document schema tests`

## Build Verification

After each task, run:
```bash
pnpm typecheck   # Must pass
pnpm lint        # Must pass
pnpm test        # Must pass
```

Only mark task complete if ALL three pass.

## Environment Variables

```bash
ANTHROPIC_API_KEY=sk-ant-...    # Required for LLM features
AIPRD_STORAGE_PATH=~/.aiprd     # Optional, default storage location
AIPRD_CONFIG_PATH=~/.aiprd/config.json  # Optional
```

## Reference Sections in SPEC.md

When implementing, reference these sections:
- §1.2 - Interview flow architecture
- §2.1-2.3 - Document types (One-Pager, PRD, Tech Spec)
- §3.2 - Gap analysis framework
- §3.4 - CPO-level review criteria
- §4.2 - Collaboration comment types
- §4.3 - Document status workflow
- §5.1 - Readiness scoring
- §6.1 - Template architecture
- §7.2 - Directory structure
- §7.3 - CLI commands
- §7.4 - Data models
- §8.1 - System prompts
- §8.2 - Interview prompts
- §8.3 - Generation prompts
