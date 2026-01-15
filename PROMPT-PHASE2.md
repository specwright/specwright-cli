# AI PRD Generator - Phase 2: Fleet Management & Prioritization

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

Build fleet management and prioritization features for the AI PRD Generator as specified in SPEC.md Part 12.

This phase adds portfolio-scale capabilities:
- Theme clustering across PRD fleet
- Duplicate/overlap detection
- Dependency mapping
- Prioritization frameworks (ICE, RICE, WSJF)
- Portfolio health dashboard
- Natural language portfolio queries

## Reference

See SPEC.md sections:
- §12.1 - The Problem at Scale
- §12.2 - AI-Assisted Fleet Operations
- §12.3 - Prioritization Frameworks
- §12.4 - Portfolio Health Dashboard
- §12.7 - Implementation phases

## Backpressure Requirements

After each task, run these checks. Only mark task complete if ALL pass:
```bash
pnpm typecheck    # tsc --noEmit
pnpm lint         # biome check
pnpm test         # vitest run
```

If checks fail, fix issues before proceeding.

---

## Phase 2.1: Portfolio Data Model

### Tasks
- [x] 2.1.1 Define Portfolio Zod schema with id, name, documents array
- [x] 2.1.2 Define PortfolioHealth schema (totalPrds, activePrds, stalePrds, avgReadiness, etc.)
- [x] 2.1.3 Define PortfolioDependency schema (fromPrd, toPrd, type, confidence, source)
- [x] 2.1.4 Define PriorityScore schema (framework, reach, impact, confidence, effort, score)
- [x] 2.1.5 Add portfolio field to Document schema (optional portfolioId reference)
- [x] 2.1.6 Extend FilesystemStorage with portfolio CRUD operations
- [x] 2.1.7 Write tests for portfolio models and storage

### Success Criteria
- Can create, read, update, delete portfolios
- Can add/remove documents from portfolios
- All schemas validate correctly
- All checks pass

### When complete
Output: `<promise>PHASE2.1_COMPLETE</promise>`

---

## Phase 2.2: Embedding & Clustering Infrastructure

### Tasks
- [x] 2.2.1 Create EmbeddingAdapter interface (embed text -> vector)
- [x] 2.2.2 Implement ClaudeEmbeddingAdapter using voyage-3 or similar
- [x] 2.2.3 Add embedding cache to avoid re-computing (store in portfolio)
- [x] 2.2.4 Implement K-means clustering algorithm (use ml-kmeans or similar lib)
- [x] 2.2.5 Implement cluster labeling via LLM (generate 2-3 word theme names)
- [x] 2.2.6 Implement cosine similarity function for duplicate detection
- [x] 2.2.7 Write tests for embedding and clustering

### Success Criteria
- Can generate embeddings for document text
- Embeddings are cached to avoid API costs
- K-means produces sensible clusters
- Theme labels are generated automatically
- All checks pass

### When complete
Output: `<promise>PHASE2.2_COMPLETE</promise>`

---

## Phase 2.3: Fleet Analytics Engine

### Tasks
- [ ] 2.3.1 Create FleetEngine class as orchestrator for fleet operations
- [ ] 2.3.2 Implement getPortfolioHealth() - compute health metrics
- [ ] 2.3.3 Implement getThemes() - cluster PRDs into themes
- [ ] 2.3.4 Implement detectDuplicates() - find similar PRDs (>0.85 cosine similarity)
- [ ] 2.3.5 Implement detectDependencies() - AI-assisted dependency detection
- [ ] 2.3.6 Implement findStalePrds() - PRDs not updated in 90+ days
- [ ] 2.3.7 Implement getBottlenecks() - teams/resources blocking multiple PRDs
- [ ] 2.3.8 Write tests for fleet analytics

### Success Criteria
- Health metrics computed correctly
- Themes group related PRDs
- Duplicates detected with confidence scores
- Dependencies detected (explicit + AI-inferred)
- Stale PRDs identified
- All checks pass

### When complete
Output: `<promise>PHASE2.3_COMPLETE</promise>`

---

## Phase 2.4: Fleet Analytics CLI Commands

### Tasks
- [ ] 2.4.1 Implement `aiprd fleet status` - portfolio health dashboard
- [ ] 2.4.2 Implement `aiprd fleet themes` - show auto-clustered themes
- [ ] 2.4.3 Implement `aiprd fleet duplicates` - show potential duplicates
- [ ] 2.4.4 Implement `aiprd fleet dependencies` - show dependency graph
- [ ] 2.4.5 Implement `aiprd fleet stale` - show PRDs needing attention
- [ ] 2.4.6 Add colored output with status icons (matching SPEC.md format)
- [ ] 2.4.7 Add --portfolio flag to scope to specific portfolio
- [ ] 2.4.8 Write integration tests for fleet analytics commands

### Success Criteria
- `aiprd fleet status` shows health dashboard per §12.4
- `aiprd fleet themes` shows clustered themes
- `aiprd fleet duplicates` shows similarity scores
- `aiprd fleet dependencies` shows graph
- All commands have --help
- All checks pass

### When complete
Output: `<promise>PHASE2.4_COMPLETE</promise>`

---

## Phase 2.5: Prioritization Frameworks

### Tasks
- [ ] 2.5.1 Define ScoringFramework type (ice, rice, wsjf, okr_alignment)
- [ ] 2.5.2 Implement ICE scorer (Impact x Confidence x Ease)
- [ ] 2.5.3 Implement RICE scorer (Reach x Impact x Confidence / Effort)
- [ ] 2.5.4 Implement WSJF scorer (Cost of Delay / Job Size)
- [ ] 2.5.5 Implement OKR alignment scorer (score PRDs against OKRs)
- [ ] 2.5.6 Add AI-assisted value prediction for scoring factors
- [ ] 2.5.7 Implement tiered prioritization (ICE filter -> OKR -> WSJF deep score)
- [ ] 2.5.8 Write tests for all scoring frameworks

### Success Criteria
- ICE/RICE/WSJF scores computed correctly
- AI can predict scoring factors from PRD content
- OKR alignment scores PRDs against strategic objectives
- Tiered prioritization filters large portfolios
- All checks pass

### When complete
Output: `<promise>PHASE2.5_COMPLETE</promise>`

---

## Phase 2.6: Fleet Operations CLI Commands

### Tasks
- [ ] 2.6.1 Implement `aiprd fleet score --framework <ice|rice|wsjf>` - batch scoring
- [ ] 2.6.2 Implement `aiprd fleet rank` - generate ranked backlog
- [ ] 2.6.3 Implement `aiprd fleet prune` - archive stale PRDs (with confirmation)
- [ ] 2.6.4 Implement `aiprd fleet merge <prd1> <prd2>` - merge duplicate PRDs
- [ ] 2.6.5 Implement `aiprd fleet align --okrs <file>` - score against OKRs
- [ ] 2.6.6 Implement `aiprd portfolio create <name>` - create portfolio
- [ ] 2.6.7 Implement `aiprd portfolio add <portfolio> <doc_id>` - add doc to portfolio
- [ ] 2.6.8 Implement `aiprd portfolio list` - list portfolios
- [ ] 2.6.9 Write integration tests for fleet operations commands

### Success Criteria
- Batch scoring applies framework to all PRDs
- Ranked backlog output is ordered by score
- Prune archives stale PRDs (with undo option)
- Merge combines duplicate PRDs intelligently
- OKR alignment shows strategic fit
- Portfolio management works
- All checks pass

### When complete
Output: `<promise>PHASE2.6_COMPLETE</promise>`

---

## Phase 2.7: Fleet AI (Natural Language Queries)

### Tasks
- [ ] 2.7.1 Implement `aiprd fleet ask "<query>"` command
- [ ] 2.7.2 Build portfolio context prompt (summarize all PRDs for LLM)
- [ ] 2.7.3 Implement query types: search, filter, aggregate, compare
- [ ] 2.7.4 Add example queries in --help (per §12.7 examples)
- [ ] 2.7.5 Implement streaming response for long answers
- [ ] 2.7.6 Write tests for fleet AI queries

### Success Criteria
- Can ask "Which PRDs address mobile checkout?"
- Can ask "What's blocking the platform team?"
- Can ask "Which initiatives have no owner?"
- Responses are accurate and cite specific PRDs
- All checks pass

### When complete
Output: `<promise>PHASE2.7_COMPLETE</promise>`

---

## Phase 2.8: Polish & Documentation

### Tasks
- [ ] 2.8.1 Add comprehensive --help for all fleet commands
- [ ] 2.8.2 Add error handling with helpful messages
- [ ] 2.8.3 Update README.md with fleet management documentation
- [ ] 2.8.4 Add fleet management section to CLAUDE.md
- [ ] 2.8.5 Write end-to-end integration test for full fleet workflow
- [ ] 2.8.6 Final lint/test pass

### Success Criteria
- All fleet commands documented
- Errors show actionable messages
- README covers fleet features
- Integration test passes full workflow
- All checks pass

### When complete
Output: `<promise>PHASE2.8_COMPLETE</promise>`

---

## Final Checklist

When all phases complete:
- [ ] All tests pass
- [ ] No lint errors
- [ ] README documents fleet commands
- [ ] `aiprd fleet --help` shows all fleet subcommands
- [ ] Can run full flow: create portfolio -> add PRDs -> analyze -> score -> rank

Output: `<promise>PHASE2_BUILD_COMPLETE</promise>`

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
3. Continue from first incomplete task in this file

---

## Dependencies to Install

Before starting, install these additional dependencies:
```bash
pnpm add ml-kmeans
```

Note: For embeddings, we'll use the existing Anthropic SDK with Claude's embedding capabilities, or optionally add @voyageai/sdk for dedicated embeddings.
