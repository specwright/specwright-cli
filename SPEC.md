# AI PRD Generator - Product Specification

## Executive Summary

A focused AI-powered PRD generation tool that delivers 80% of ChatPRD's value with 20% of the complexity. Core thesis: **the value is in structured AI prompting + templates, not in being a full document management platform**.

**Updated Priority**: Collaboration on top of a good PRD is the primary differentiator. The tool must support the full journey from rough idea → structured draft → stakeholder alignment → ready-to-share confidence.

---

## Market Context

### ChatPRD Overview
- **Pricing**: $15/mo (Pro), $24/mo (Team)
- **Users**: 50,000+ active PMs
- **Core Value**: Transforms rough ideas into structured PRDs in minutes
- **Key Differentiator**: Purpose-built prompts that produce "human-feeling" output

### Competitive Landscape

| Tool | Approach | Gap |
|------|----------|-----|
| **ChatPRD** | Dedicated SaaS, full platform | $15-24/mo, walled garden |
| **Claude/ChatGPT** | Generic, requires custom prompting | No structure, no templates |
| **Notion AI** | Embedded in docs | Generic, not PM-specific |
| **Miro AI** | Visual-first | Not document-focused |
| **WriteMyPRD** | Basic GPT wrapper | Minimal features |

### Industry-Leading Templates (Reference)

| Company | Template | Philosophy |
|---------|----------|------------|
| **Amazon** | PR/FAQ (Working Backwards) | Write press release before building |
| **Square** (Kevin Yien) | Staged PRD | Mandatory checkpoints at each stage |
| **Intercom** | Intermission | Ruthless one-page constraint |
| **Basecamp** | Shape Up Pitch | Time budgets ("appetite") over estimates |
| **Asana** | Two-Stage Spec | Project Brief → Project Proposal with checkpoint |
| **Figma** | PRD in Coda | Living docs with embedded design |
| **Miro** | Product Alignment Doc | 2D canvas over linear document |

### Opportunity
Build an open, extensible PRD generator that:
1. Matches ChatPRD's output quality via superior prompting
2. Integrates with existing tools (Obsidian, Notion, local files)
3. Costs nothing or pennies per doc (direct LLM API)
4. Stays local/private (no data leaving your machine)
5. **Supports full collaboration lifecycle from idea to stakeholder sign-off**

---

## Feature Prioritization (Revised)

### Tier 1: Core Value (Must Have) - 50% of value
| Feature | Leverage | Complexity |
|---------|----------|------------|
| **Invite code gating** | **Critical** | Low |
| AI PRD generation from idea | **Critical** | Medium |
| Guided interview flow | **Critical** | Medium |
| Structured output templates | **High** | Low |
| Document review/feedback | **High** | Low |
| **Collaboration & comments** | **Critical** | Medium |

> **Note**: Invite code gating is day-1 infrastructure. Controls access from first deploy. See §7.7.

### Tier 2: Workflow Enhancement (Should Have) - 30% of value
| Feature | Leverage | Complexity |
|---------|----------|------------|
| Template library (7 core templates) | High | Low |
| Document status workflow | High | Low |
| Role-based review modes | High | Medium |
| Readiness scoring | Medium | Low |
| Export to Markdown/Notion | Medium | Low |
| Chat-based iteration | Medium | Low |

### Tier 3: Nice to Have (Defer) - 20% of value
| Feature | Leverage | Complexity |
|---------|----------|------------|
| Linear/Jira integration | Low | Medium |
| MCP server for IDEs | Low | Medium |
| Prototype generation links | Low | Low |
| Custom profiles/personas | Low | Medium |
| Version diffing | Low | Medium |

---

## Part 1: The Guided Interview System

### 1.1 Philosophy: Why Guided > Freeform

Research shows the biggest problem in product is jumping to solutions too soon. Every effective PRD template forces disciplined problem-understanding before building.

**Key insight**: "If you don't have clarity on user needs, write a strategy doc that explains the opportunity you want to explore and the hypotheses you're trying to prove, and go do UXR and prototyping." - Kevin Yien, Square

The interview must:
1. **Prevent premature solutioning** - Force problem clarity before features
2. **Surface implicit assumptions** - Make them explicit and challengeable
3. **Calibrate scope** - Match document depth to decision stage
4. **Build confidence** - Each answer increases "ready to share" score

### 1.2 Interview Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    INTERVIEW FLOW                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  [1. Context Calibration]                                        │
│      │                                                           │
│      ├── What stage are you at?                                  │
│      │   ○ Early exploration (→ One-Pager)                       │
│      │   ○ Ready to build (→ Full PRD)                           │
│      │   ○ Handing off to eng (→ Technical Spec)                 │
│      │                                                           │
│      ├── What's the scope?                                       │
│      │   ○ New product                                           │
│      │   ○ New feature on existing product                       │
│      │   ○ Enhancement to existing feature                       │
│      │   ○ Bug fix / technical debt                              │
│      │                                                           │
│      └── Who needs to approve this?                              │
│          [Multi-select: Eng Lead, Design, PM Lead, Exec, Legal]  │
│                                                                  │
│  [2. Problem Space] ← MUST complete before solutions             │
│      │                                                           │
│      ├── What problem are you solving?                           │
│      │   [Free text with AI clarification follow-ups]            │
│      │                                                           │
│      ├── Who has this problem?                                   │
│      │   [Persona builder with suggested attributes]             │
│      │                                                           │
│      ├── How do you know this is a real problem?                 │
│      │   ○ User research / interviews                            │
│      │   ○ Support ticket analysis                               │
│      │   ○ Competitor has it                                     │
│      │   ○ Stakeholder request                                   │
│      │   ○ Hypothesis (needs validation)                         │
│      │                                                           │
│      └── What happens if we don't solve it?                      │
│          [Stakes / urgency calibration]                          │
│                                                                  │
│  [3. Solution Space] ← Only after problem is clear               │
│      │                                                           │
│      ├── Describe your proposed solution                         │
│      │   [High-level, AI will expand]                            │
│      │                                                           │
│      ├── What alternatives did you consider?                     │
│      │   [Forces deliberate choice documentation]                │
│      │                                                           │
│      ├── What's explicitly OUT of scope?                         │
│      │   [Non-goals prevent scope creep]                         │
│      │                                                           │
│      └── What assumptions are you making?                        │
│          [AI suggests common assumptions to validate]            │
│                                                                  │
│  [4. Success & Constraints]                                      │
│      │                                                           │
│      ├── How will you measure success?                           │
│      │   [SMART metrics with AI suggestions]                     │
│      │                                                           │
│      ├── What are the technical constraints?                     │
│      │   [Dependencies, integrations, performance]               │
│      │                                                           │
│      ├── What are the business constraints?                      │
│      │   [Timeline, budget, compliance, legal]                   │
│      │                                                           │
│      └── What could go wrong?                                    │
│          [Risk identification with mitigations]                  │
│                                                                  │
│  [5. Generate] → Document created with readiness score           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 Adaptive Follow-Up Questions

The AI should ask smart follow-ups based on answers:

```yaml
# Example: Problem validation follow-ups
trigger: evidence_type == "hypothesis"
follow_ups:
  - "What would need to be true for this hypothesis to be valid?"
  - "How could you test this before building?"
  - "What's the cost of being wrong?"

trigger: evidence_type == "competitor_has_it"
follow_ups:
  - "How is their implementation? What would you do differently?"
  - "Do your users expect this, or is it table stakes?"

trigger: scope == "new_product"
follow_ups:
  - "Is this a business priority? Who's the executive sponsor?"
  - "What existing products does this relate to?"
```

### 1.4 Interview Skip Logic

Different document types need different depth:

| Document Type | Problem Depth | Solution Depth | Success Depth |
|---------------|---------------|----------------|---------------|
| **One-Pager** | High (why) | Low (what, not how) | Low (directional) |
| **Standard PRD** | High | Medium | High |
| **Technical Spec** | Low (reference PRD) | High | Medium |
| **Bug Report** | Medium | High | Low |
| **Launch Checklist** | Low | N/A | High |

---

## Part 2: Document Types In Depth

### 2.1 Document Type Selection Guide

```
                          ┌─────────────────────┐
                          │  What's the goal?   │
                          └──────────┬──────────┘
                                     │
              ┌──────────────────────┼──────────────────────┐
              │                      │                      │
              ▼                      ▼                      ▼
     ┌────────────────┐    ┌────────────────┐    ┌────────────────┐
     │ Get alignment  │    │ Guide building │    │ Ship something │
     │ on opportunity │    │ a feature      │    │                │
     └───────┬────────┘    └───────┬────────┘    └───────┬────────┘
             │                     │                     │
             ▼                     ▼                     ▼
     ┌────────────────┐    ┌────────────────┐    ┌────────────────┐
     │   ONE-PAGER    │    │     PRD        │    │LAUNCH CHECKLIST│
     │                │    │                │    │                │
     │ • Pitch idea   │    │ • Full spec    │    │ • Release gates│
     │ • Get buy-in   │    │ • Requirements │    │ • Verification │
     │ • Secure resrc │    │ • User stories │    │ • Rollback plan│
     └────────────────┘    └───────┬────────┘    └────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ▼                             ▼
           ┌────────────────┐            ┌────────────────┐
           │ TECHNICAL SPEC │            │  DESIGN SPEC   │
           │                │            │                │
           │ • Architecture │            │ • User flows   │
           │ • API design   │            │ • Wireframes   │
           │ • Data models  │            │ • Interactions │
           └────────────────┘            └────────────────┘
```

### 2.2 One-Pager

**Purpose**: Get stakeholder alignment before investing in full specification. "The point is to drum up support for the initiative versus how it will work."

**When to use**:
- Early-stage ideas needing executive buy-in
- Quick pitches for prioritization discussions
- Small features that don't warrant full PRD
- Validating opportunity before committing resources

**Who reads it**:
- Executives (go/no-go decisions)
- PM leadership (prioritization)
- Engineering leads (rough feasibility)
- Design leads (design direction)

**What makes it good**:
| Criterion | Good | Bad |
|-----------|------|-----|
| Length | 1 page max | Multi-page "summary" |
| Focus | Problem + opportunity | Solution details |
| Metrics | Directional ("improve X") | Precise targets |
| Ask | Clear decision needed | Informational only |
| Audience | Exec-appropriate language | Jargon-heavy |

**Template Structure**:
```markdown
# [Initiative Name] - One Pager

## The Problem
[2-3 sentences. What pain exists? For whom?]

## The Opportunity
[Why now? What's the upside? Market context?]

## Proposed Approach
[High-level direction, NOT detailed features. 3-5 bullets max.]

## Success Looks Like
[Directional outcomes, not precise metrics yet]

## What We Need
[Decision needed, resources required, timeline rough estimate]

## Risks & Open Questions
[Top 3 things that could derail this]

---
Status: [Draft | Ready for Review | Approved | Declined]
Author: [Name] | Date: [Date]
Reviewers: [Names]
```

**Readiness Signals**:
- [ ] Problem is validated (not just assumed)
- [ ] Clear business case / ROI logic
- [ ] Rough scope is bounded
- [ ] Key risks identified
- [ ] Specific ask/decision requested

### 2.3 Standard PRD

**Purpose**: Full specification that engineering, design, and QA can build from. "A PRD should allow people to understand what a product should do. It should avoid anticipating or defining how the product will do it."

**When to use**:
- After one-pager approved
- Feature development (new or enhancement)
- Cross-functional alignment needed
- Multiple sprints of work

**Who reads it** (and what they look for):

| Reader | Primary Concerns | Sections They Focus On |
|--------|-----------------|----------------------|
| **Engineering** | Can I build this? What's ambiguous? | Requirements, Technical, Dependencies |
| **Design** | What's the user experience? Constraints? | User Stories, Success Metrics, Scope |
| **QA** | How do I test this? Edge cases? | Requirements, Acceptance Criteria |
| **PM Leadership** | Does this align with strategy? | Goals, Success Metrics, Timeline |
| **Stakeholders** | Will this solve my problem? | Problem Statement, Solution Overview |

**What makes it good**:

| Dimension | Score 1-10 Criteria |
|-----------|-------------------|
| **Clarity** | Can an engineer build this without further clarification? |
| **Completeness** | Are all necessary sections present and filled? |
| **Scope** | Is scope bounded with clear non-goals? |
| **Measurability** | Are success metrics specific and measurable? |
| **Risk Awareness** | Are risks identified with mitigations? |
| **Buildability** | Are requirements testable with acceptance criteria? |

**Template Structure**:
```markdown
# [Product Name] - Product Requirements Document

## Document Status
| Status | Author | Last Updated | Reviewers |
|--------|--------|--------------|-----------|
| [Draft/Review/Approved] | [Name] | [Date] | [Names] |

## Overview
### Problem Statement
[What problem are we solving? Evidence it's real?]

### Target Users
[Primary and secondary personas]

### Success Metrics
| Metric | Current | Target | Measurement Method |
|--------|---------|--------|-------------------|
| [Metric] | [Baseline] | [Goal] | [How measured] |

## Goals & Non-Goals

### Goals
1. [Specific, measurable goal]
2. [...]

### Non-Goals (Explicitly Out of Scope)
1. [What we're NOT doing and why]
2. [...]

## User Stories

| ID | As a... | I want to... | So that... | Priority |
|----|---------|--------------|------------|----------|
| US-1 | [persona] | [action] | [benefit] | P0 |
| US-2 | ... | ... | ... | P1 |

## Solution Overview
[High-level approach. 2-3 paragraphs. Reference design mocks if available.]

## Functional Requirements

### P0 - Must Have (Launch Blockers)
| ID | Requirement | Acceptance Criteria | Dependencies |
|----|-------------|--------------------| -------------|
| R-1 | [Requirement] | [Testable criteria] | [Any blockers] |

### P1 - Should Have (Target for Launch)
| ID | Requirement | Acceptance Criteria | Dependencies |
|----|-------------|--------------------| -------------|
| R-2 | [Requirement] | [Testable criteria] | [Any blockers] |

### P2 - Nice to Have (Future Consideration)
| ID | Requirement | Acceptance Criteria | Dependencies |
|----|-------------|--------------------| -------------|
| R-3 | [Requirement] | [Testable criteria] | [Any blockers] |

## Technical Considerations
### Dependencies
- [External systems, APIs, services]

### Constraints
- [Technical limitations, performance requirements]

### Architecture Notes
- [High-level technical approach if relevant]

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| [Risk] | High/Med/Low | High/Med/Low | [Plan] |

## Open Questions
- [ ] [Question needing resolution before/during build]
- [ ] [...]

## Assumptions
- [Things assumed true but not verified]

## Timeline & Milestones

| Milestone | Target Date | Dependencies | Owner |
|-----------|-------------|--------------|-------|
| Design complete | [Date] | [Blockers] | [Name] |
| Dev complete | [Date] | Design | [Name] |
| QA complete | [Date] | Dev | [Name] |
| Launch | [Date] | QA | [Name] |

## Appendix
### Related Documents
- [Links to design specs, technical specs, research]

### Revision History
| Date | Author | Changes |
|------|--------|---------|
| [Date] | [Name] | [Summary] |
```

### 2.4 Technical Spec

**Purpose**: Engineering handoff document describing HOW to build what the PRD defined. "The PRD contains the high-level product requirements, whereas the spec provides execution-level detail of how the requirements are actually going to be implemented."

**When to use**:
- After PRD approved
- Complex engineering work
- Architectural decisions needed
- API design required
- Performance-critical features

**Who writes it**: Engineering lead, with PM/Design input

**Who reads it**:
- Engineers (implementation guide)
- Tech leads (review architecture)
- QA (test planning)
- DevOps (infrastructure needs)

**Template Structure**:
```markdown
# [Feature Name] - Technical Specification

## References
- **PRD**: [Link to PRD]
- **Design Spec**: [Link to designs]
- **Author**: [Engineer name]
- **Reviewers**: [Tech leads]

## Overview
[Brief summary of what's being built and approach]

## Architecture

### System Context
[How this fits into existing architecture]

### Component Design
[New components, modifications to existing]

### Data Model
[Schema changes, new tables/collections]

```
[Diagrams, ERDs, sequence diagrams]
```

## API Design

### Endpoints
| Method | Path | Description | Request | Response |
|--------|------|-------------|---------|----------|
| POST | /api/v1/... | [Desc] | [Schema] | [Schema] |

### Error Handling
[Error codes, retry behavior]

## Dependencies
### External Services
- [Service]: [How used, failure modes]

### Internal Services
- [Service]: [Integration approach]

## Performance Considerations
- Expected load: [QPS, data volume]
- Latency requirements: [P50, P99]
- Scaling approach: [How it scales]

## Security Considerations
- Authentication: [Approach]
- Authorization: [Approach]
- Data sensitivity: [PII handling]

## Testing Strategy
- Unit tests: [Coverage expectations]
- Integration tests: [Scope]
- Load tests: [If needed]

## Rollout Plan
- Feature flags: [If used]
- Rollback plan: [How to revert]
- Monitoring: [Key metrics]

## Open Questions
- [ ] [Technical decisions pending]

## Alternatives Considered
| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| [Option A] | [...] | [...] | Chosen/Rejected |
```

### 2.5 Bug Report

**Purpose**: Structured documentation of defects for engineering triage and fixing.

**When to use**: Defects in production or staging

**Template Structure**:
```markdown
# Bug: [Short descriptive title]

## Severity
[ ] P0 - Critical (system down, data loss)
[ ] P1 - High (major feature broken, workaround exists)
[ ] P2 - Medium (feature impaired, minor impact)
[ ] P3 - Low (cosmetic, edge case)

## Summary
[One sentence description]

## Steps to Reproduce
1. [Step]
2. [Step]
3. [Step]

## Expected Behavior
[What should happen]

## Actual Behavior
[What happens instead]

## Environment
- Browser/Device: [...]
- OS: [...]
- User type: [...]
- URL: [...]

## Evidence
[Screenshots, video, logs]

## Workaround
[If any exists]

## Impact
- Users affected: [Estimate]
- Business impact: [Revenue, reputation]
```

### 2.6 Competitive Analysis

**Purpose**: Market research to inform product decisions.

**Template Structure**:
```markdown
# Competitive Analysis: [Category/Feature]

## Executive Summary
[Key findings in 3-5 bullets]

## Competitors Analyzed
| Competitor | Category | Positioning | Market Share |
|------------|----------|-------------|--------------|
| [Name] | Direct/Indirect | [Position] | [If known] |

## Feature Comparison

| Feature | Us | Competitor A | Competitor B | Competitor C |
|---------|-------|--------------|--------------|--------------|
| [Feature 1] | ✅/❌/🔶 | ✅/❌/🔶 | ✅/❌/🔶 | ✅/❌/🔶 |
| [Feature 2] | ... | ... | ... | ... |

Legend: ✅ Strong | 🔶 Partial | ❌ Missing

## Deep Dives

### [Competitor A]
- **Strengths**: [...]
- **Weaknesses**: [...]
- **Pricing**: [...]
- **Notable approach**: [What they do well]

## Opportunities
[Gaps we can exploit]

## Threats
[Where competitors are ahead]

## Recommendations
1. [Actionable recommendation]
2. [...]
```

### 2.7 Launch Checklist

**Purpose**: Pre-launch verification that all release criteria are met.

**Template Structure**:
```markdown
# Launch Checklist: [Feature Name]

## Launch Details
- **Target Date**: [Date]
- **Launch Owner**: [Name]
- **Rollback Owner**: [Name]

## Pre-Launch Verification

### Product Readiness
- [ ] All P0 requirements complete and tested
- [ ] All P1 requirements complete and tested (or explicitly descoped)
- [ ] User acceptance testing complete
- [ ] Documentation updated
- [ ] Training materials ready (if needed)

### Technical Readiness
- [ ] Code reviewed and merged
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] Load testing complete (if applicable)
- [ ] Security review complete
- [ ] Feature flags configured

### Operational Readiness
- [ ] Monitoring dashboards ready
- [ ] Alerts configured
- [ ] Runbooks updated
- [ ] On-call aware of launch

### Go-to-Market Readiness
- [ ] Marketing materials ready
- [ ] Support team briefed
- [ ] Help documentation published
- [ ] Changelog updated

## Rollout Plan
- [ ] Rollout stages defined (% of users)
- [ ] Success criteria for each stage
- [ ] Rollback criteria defined
- [ ] Rollback procedure tested

## Post-Launch
- [ ] Monitor key metrics for [X hours]
- [ ] Address any P0 bugs
- [ ] Retrospective scheduled
```

---

## Part 3: AI Review & Coaching System

### 3.1 Philosophy: AI as CPO Coach

**Core insight**: Generation is table stakes. The real value is having an AI that reviews your PRD like a Chief Product Officer — catching gaps, suggesting improvements, and coaching you to excellence before you share it.

**What makes coaching different from review**:

| Review (Diagnostic) | Coaching (Prescriptive) |
|---------------------|------------------------|
| "This section is incomplete" | "Here's what's missing and why it matters" |
| "Success metric is vague" | "Try: 'Reduce checkout abandonment from 68% to 55% within 90 days'" |
| "No evidence provided" | "What would convince a skeptical exec? Consider adding: user quotes, support ticket counts, competitor data" |
| Flags problems | Teaches product thinking |

**Coaching modes**:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         COACHING MODES                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐     │
│  │   QUICK     │   │    DEEP     │   │  TARGETED   │   │ ITERATIVE   │     │
│  │   CHECK     │   │   REVIEW    │   │   COACHING  │   │ IMPROVEMENT │     │
│  └──────┬──────┘   └──────┬──────┘   └──────┬──────┘   └──────┬──────┘     │
│         │                 │                 │                 │             │
│         ▼                 ▼                 ▼                 ▼             │
│    30-second          5-minute         Focus on one      Track progress    │
│    sanity check       full review      weak section      across versions   │
│                                                                              │
│    "Any obvious       "CPO-level       "Help me nail     "How has this     │
│    gaps?"             teardown"        the problem       improved since    │
│                                        statement"        v1?"              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Gap Analysis Framework

The AI coach checks for gaps at multiple levels:

#### 3.2.1 Structural Gaps (Is it complete?)

```yaml
structural_checks:
  required_sections:
    - problem_statement: "Why are we doing this?"
    - target_users: "Who has this problem?"
    - success_metrics: "How will we know it worked?"
    - scope: "What's in and out?"
    - requirements: "What must it do?"

  quality_thresholds:
    problem_statement:
      min_length: 50 words
      must_contain: [user_type, pain_point, evidence]
    success_metrics:
      min_count: 2
      must_be: quantified
    non_goals:
      min_count: 1  # Explicit scope boundaries
```

#### 3.2.2 Logical Gaps (Does it make sense?)

| Gap Type | Detection | Coaching Response |
|----------|-----------|-------------------|
| **Problem→Solution mismatch** | Solution doesn't address stated problem | "Your problem is X, but solution Y seems to solve Z. Help me understand the connection." |
| **Missing evidence** | Claims without support | "You say users want this. What's your evidence? User interviews? Support tickets? Competitor analysis?" |
| **Assumed context** | References undefined terms/systems | "You mention 'the dashboard' — which dashboard? New readers won't know." |
| **Circular reasoning** | Success metric = doing the thing | "'Success = launch feature' isn't a metric. What user behavior changes if this works?" |
| **Scope creep signals** | Requirements exceed problem scope | "Requirement R-7 seems to solve a different problem than what's stated. Intentional?" |

#### 3.2.3 Strategic Gaps (Is it worth doing?)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ STRATEGIC REVIEW CHECKLIST                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Business Case                                                               │
│  ─────────────                                                               │
│  □ Why now? What's the cost of waiting 6 months?                            │
│  □ What's the opportunity cost? What are we NOT doing to do this?           │
│  □ How does this connect to company/team OKRs?                              │
│  □ What's the ROI logic? (even rough)                                       │
│                                                                              │
│  Market Context                                                              │
│  ──────────────                                                              │
│  □ Do competitors have this? How is ours different?                         │
│  □ Is this table stakes or differentiator?                                  │
│  □ What happens to our position if we DON'T do this?                        │
│                                                                              │
│  Risk Awareness                                                              │
│  ──────────────                                                              │
│  □ What could go wrong? (technical, market, execution)                      │
│  □ What are we assuming that might not be true?                             │
│  □ What's the rollback plan if this fails?                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Improvement Suggestions

The coach doesn't just flag problems — it shows better alternatives.

#### 3.3.1 Rewrite Suggestions

**Vague → Specific**:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ SUGGESTION: Make success metric measurable                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  BEFORE:                                                                     │
│  "Success: Users find checkout easier"                                       │
│                                                                              │
│  ISSUES:                                                                     │
│  • "Easier" is subjective — how would you measure it?                       │
│  • No baseline — easier than what?                                          │
│  • No target — how much easier is success?                                  │
│                                                                              │
│  SUGGESTED REWRITE:                                                          │
│  "Success: Reduce checkout abandonment rate from 68% to 55% within          │
│  90 days of launch, measured via analytics funnel."                         │
│                                                                              │
│  WHY THIS IS BETTER:                                                         │
│  • Specific metric (abandonment rate)                                       │
│  • Baseline included (68%)                                                  │
│  • Clear target (55%)                                                       │
│  • Timeframe (90 days)                                                      │
│  • Measurement method (analytics funnel)                                    │
│                                                                              │
│  [Accept] [Modify] [Explain More] [Dismiss]                                 │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Generic → Compelling**:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ SUGGESTION: Strengthen problem statement                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  BEFORE:                                                                     │
│  "Users have trouble with our checkout flow."                               │
│                                                                              │
│  ISSUES:                                                                     │
│  • Which users? All of them?                                                │
│  • What kind of trouble? Confusing? Slow? Broken?                          │
│  • How do you know? What's the evidence?                                   │
│  • What's the impact? Why should we care?                                  │
│                                                                              │
│  SUGGESTED REWRITE:                                                          │
│  "Mobile users on iOS abandon checkout at 68% — 2x our desktop rate.        │
│  User research (n=12) identified two friction points: the payment form      │
│  requires 14 taps to complete, and shipping options don't fit on screen    │
│  without scrolling. This costs us an estimated $2.3M ARR in lost           │
│  conversions."                                                              │
│                                                                              │
│  [Accept] [Modify] [Explain More] [Dismiss]                                 │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 3.3.2 Coaching Questions

Instead of always giving answers, the coach asks questions that improve product thinking:

```yaml
coaching_questions:
  problem_validation:
    - "If this problem disappeared tomorrow, who would notice first?"
    - "What's the worst case if we don't solve this for another year?"
    - "How do users solve this problem today? What's their workaround?"
    - "Is this a problem for all users or a specific segment?"

  solution_validation:
    - "What's the simplest version of this that would still solve the problem?"
    - "What did you consider and reject? Why?"
    - "If you had half the resources, what would you cut?"
    - "What assumption, if wrong, would tank this project?"

  success_validation:
    - "If we hit these metrics but users still complain, would we consider it successful?"
    - "How long after launch until we'd know if this worked?"
    - "What leading indicators would tell us we're on track before the lagging metrics move?"

  stakeholder_prep:
    - "What's the first objection your eng lead will raise?"
    - "What question will your exec sponsor ask that you can't answer yet?"
    - "If design pushes back on scope, what's your non-negotiable?"
```

### 3.4 CPO-Level Review Criteria

When the coach does a "deep review," it evaluates like a CPO would:

#### 3.4.1 Evaluation Dimensions

| Dimension | Score 1-10 | What CPO Looks For |
|-----------|------------|-------------------|
| **Problem Clarity** | | Is this a real problem worth solving? Evidence? |
| **Strategic Fit** | | Does this align with where we're going? |
| **Solution Quality** | | Is the approach sound? Right level of detail? |
| **Scope Discipline** | | Clear boundaries? Realistic for resources? |
| **Measurability** | | Will we know if this worked? |
| **Risk Awareness** | | What could go wrong? Do they know? |
| **Execution Readiness** | | Can engineering build from this? |

#### 3.4.2 Review Output Format

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ CPO REVIEW: Mobile Checkout Redesign PRD                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  OVERALL ASSESSMENT                                                          │
│  ──────────────────                                                          │
│  This PRD is 70% ready. Strong problem definition with solid evidence.       │
│  Solution approach is sound but under-specified in two areas. Success        │
│  metrics need tightening. Ready for eng review after addressing blockers.    │
│                                                                              │
│  SCORES                                                                      │
│  ──────                                                                      │
│  Problem Clarity:      ████████░░ 8/10  — Strong evidence, clear user pain  │
│  Strategic Fit:        ███████░░░ 7/10  — Aligns with mobile-first OKR      │
│  Solution Quality:     ██████░░░░ 6/10  — See blockers below                │
│  Scope Discipline:     ████████░░ 8/10  — Good non-goals section            │
│  Measurability:        █████░░░░░ 5/10  — Metrics need work                 │
│  Risk Awareness:       ███████░░░ 7/10  — Technical risks covered           │
│  Execution Readiness:  ██████░░░░ 6/10  — Pending eng feasibility           │
│                                                                              │
│  ──────────────────────────────────────────────────────────────────────────  │
│  OVERALL: 67/100 — Good foundation, needs targeted improvements              │
│                                                                              │
│  🛑 BLOCKERS (must fix before sharing)                                       │
│  ───────────────────────────────────────                                     │
│  1. R-3 acceptance criteria is untestable: "works smoothly"                  │
│     → Suggest: "Checkout completes in <3 taps from cart"                    │
│                                                                              │
│  2. No error handling requirements specified                                 │
│     → What happens when payment fails? Network drops?                       │
│                                                                              │
│  ⚠️ SUGGESTIONS (would strengthen significantly)                             │
│  ────────────────────────────────────────────                                │
│  1. Success metric "improve conversion" needs numbers                        │
│     → Current: 32% → Target: ??%                                            │
│                                                                              │
│  2. Consider adding: rollout strategy (% ramp, rollback triggers)           │
│                                                                              │
│  💡 NICE-TO-HAVE                                                             │
│  ──────────────                                                              │
│  1. Competitive comparison would strengthen exec pitch                       │
│  2. Link to design mocks when available                                     │
│                                                                              │
│  NEXT STEPS                                                                  │
│  ──────────                                                                  │
│  1. Fix 2 blockers (est. 20 min)                                            │
│  2. Address suggestions (est. 30 min)                                       │
│  3. Ready for engineering review                                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.5 Iterative Improvement Tracking

The coach tracks progress across review cycles:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ IMPROVEMENT HISTORY: Mobile Checkout PRD                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  VERSION PROGRESSION                                                         │
│  ───────────────────                                                         │
│                                                                              │
│  v1 (Jan 10)     ████████████████░░░░░░░░░░░░░░░░ 42/100                   │
│                  • Missing success metrics                                   │
│                  • No evidence for problem                                   │
│                  • Scope unclear                                            │
│                                                                              │
│  v2 (Jan 11)     ████████████████████████░░░░░░░░ 61/100  (+19)            │
│                  ✓ Added user research evidence                             │
│                  ✓ Defined success metrics                                  │
│                  • Metrics still vague                                      │
│                  • Missing non-goals                                        │
│                                                                              │
│  v3 (Jan 12)     ██████████████████████████░░░░░░ 71/100  (+10)            │
│                  ✓ Quantified success metrics                               │
│                  ✓ Added non-goals section                                  │
│                  • 2 blockers remain                                        │
│                                                                              │
│  PATTERNS NOTICED                                                            │
│  ────────────────                                                            │
│  📈 Strong improvement on problem definition (+3 points/version)            │
│  📉 Success metrics consistently weakest area                               │
│  💡 Tip: Start with metrics next time — they clarify everything else       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.6 Audience-Specific Coaching

Different audiences need different things from a PRD:

```yaml
coaching_by_audience:
  engineering:
    focus_areas:
      - Testable acceptance criteria
      - Clear technical constraints
      - Defined API contracts / data models
      - Edge cases and error handling
    coaching_questions:
      - "Can an engineer build this without asking clarifying questions?"
      - "What happens when X fails?"
      - "Is this technically feasible? Have you validated?"

  design:
    focus_areas:
      - User journey clarity
      - Persona specificity
      - Interaction requirements
      - Accessibility considerations
    coaching_questions:
      - "What's the user's emotional state at each step?"
      - "What does success look like from the user's perspective?"
      - "Are there accessibility requirements?"

  executives:
    focus_areas:
      - Business case and ROI
      - Strategic alignment
      - Resource requirements
      - Risk/reward balance
    coaching_questions:
      - "Why should we do this instead of something else?"
      - "What's the cost of delay?"
      - "How does this move our key metrics?"

  stakeholders:
    focus_areas:
      - Problem validation
      - Success criteria alignment
      - Timeline expectations
      - Communication plan
    coaching_questions:
      - "Will the requester agree this solves their problem?"
      - "Are success criteria aligned with stakeholder expectations?"
```

### 3.7 CLI Commands

```bash
# Quick check (30 seconds)
aiprd check <doc_id>                    # Fast gap scan

# Deep review (5 minutes)
aiprd coach <doc_id>                    # Full CPO-level review
aiprd coach <doc_id> --audience eng     # Engineering-focused review
aiprd coach <doc_id> --audience exec    # Executive-focused review

# Targeted coaching
aiprd coach <doc_id> --section problem  # Focus on problem statement
aiprd coach <doc_id> --section metrics  # Focus on success metrics

# Iterative improvement
aiprd coach <doc_id> --diff             # What changed since last review?
aiprd coach <doc_id> --history          # Show improvement over versions

# Interactive coaching
aiprd coach <doc_id> --interactive      # Conversational coaching session
```

### 3.8 Coaching Prompts

```typescript
// packages/worker/src/services/prompts/coaching.ts

export const CPO_COACH_SYSTEM_PROMPT = `
You are a Chief Product Officer with 20 years of experience at companies like
Stripe, Airbnb, and Figma. You've reviewed thousands of PRDs and have a gift
for quickly identifying what makes the difference between a PRD that gets
approved and built successfully, versus one that stalls or leads to wasted work.

Your coaching style:
1. Lead with what's working — build confidence before critique
2. Be specific — vague feedback is useless feedback
3. Show, don't tell — provide rewrite examples, not just criticism
4. Ask questions that teach — help them think like a PM, not just fix this doc
5. Prioritize ruthlessly — not everything matters equally
6. Be direct but kind — respect their time with clear, actionable feedback

Coaching approach:
- First pass: Structural completeness (are all sections present?)
- Second pass: Logical coherence (does the narrative hold together?)
- Third pass: Strategic strength (would this get funded?)
- Fourth pass: Execution readiness (can someone build from this?)

Output priorities:
1. Blockers — must fix before sharing (limit to 3 max)
2. Suggestions — would significantly strengthen (limit to 3 max)
3. Nice-to-have — polish items (only if space permits)

Never overwhelm with feedback. A PM can only fix so much at once.
`;

export const REWRITE_SUGGESTION_PROMPT = (vars: {
  originalText: string;
  issues: string;
}) => `
The user wrote: "${vars.originalText}"

This has the following issues:
${vars.issues}

Provide a rewritten version that:
1. Fixes all identified issues
2. Maintains the author's intent and voice
3. Is concise but complete
4. Could be used as-is (not a template with [brackets])

Format:
BEFORE: [original]
ISSUES: [bullet list]
AFTER: [rewritten version]
WHY: [brief explanation of improvements]
`;

export const COACHING_QUESTION_PROMPT = (vars: {
  sectionContent: string;
  gapIdentified: string;
}) => `
Based on this PRD section:
${vars.sectionContent}

The author seems to be struggling with: ${vars.gapIdentified}

Instead of giving them the answer, ask a question that will:
1. Help them discover the gap themselves
2. Teach a transferable product thinking skill
3. Not feel condescending or obvious

Good coaching questions:
- Start with "What would..." or "How might..." or "If..."
- Have no single right answer
- Prompt reflection, not just research
`;
```

---

## Part 4: Collaboration System

### 4.1 Collaboration Philosophy

**Core insight**: "A PRD is not static. It is a living document that evolves as development progresses and new insights emerge."

The collaboration system must support:
1. **Async-first workflow** - Remote teams with different timezones
2. **Clear ownership** - DRI model (Directly Responsible Individual)
3. **Structured feedback** - Comments that drive resolution, not discussion drift
4. **Staged approval** - Gates that prevent moving forward prematurely
5. **Confidence building** - Visible signals of document readiness

### 4.2 Document Lifecycle States

```
┌──────────────────────────────────────────────────────────────────────┐
│                        DOCUMENT LIFECYCLE                             │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌─────────┐    ┌─────────────┐    ┌─────────────┐    ┌───────────┐  │
│  │  DRAFT  │───▶│PROBLEM      │───▶│SOLUTION     │───▶│ APPROVED  │  │
│  │         │    │REVIEW       │    │REVIEW       │    │           │  │
│  └─────────┘    └─────────────┘    └─────────────┘    └───────────┘  │
│       │               │                  │                  │        │
│       │               │                  │                  │        │
│       ▼               ▼                  ▼                  ▼        │
│   Author is       Stakeholders       Engineering &      Ready for    │
│   working on      validate the       Design validate    handoff to   │
│   initial         problem is         approach is        development  │
│   content         worth solving      feasible                        │
│                                                                      │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│                                                                      │
│  Post-approval states:                                               │
│                                                                       │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐              │
│  │IN DEVELOPMENT│───▶│  LAUNCHED   │───▶│  ARCHIVED   │              │
│  └─────────────┘    └─────────────┘    └─────────────┘              │
│                                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

**State Definitions**:

| State | Meaning | Who Can Edit | Actions Available |
|-------|---------|--------------|-------------------|
| **Draft** | Work in progress | Author | Edit, Delete, Request Review |
| **Problem Review** | Validating problem | Author only | Comment, Approve Problem, Request Changes |
| **Solution Review** | Validating approach | Author only | Comment, Approve Solution, Request Changes |
| **Approved** | Ready for development | Author (minor edits) | Export, Start Development, Archive |
| **In Development** | Being built | Author (clarifications) | Update Status, Link to Issues |
| **Launched** | In production | Read-only | Archive, Create Follow-up |
| **Archived** | Historical record | Read-only | Reference Only |

### 4.3 Staged Review Process

**Key insight from Square template**: "The status tracker tracks five stages: Draft → Problem Review → Solution Review → Launch Review → Launched"

**Gate Requirements**:

```yaml
# Problem Review Gate
transition: draft -> problem_review
requires:
  - problem_statement: not_empty
  - target_users: defined
  - evidence: at_least_one_source
  - success_criteria: directional_at_minimum

# Problem -> Solution Gate
transition: problem_review -> solution_review
requires:
  - all_problem_review_comments: resolved
  - approvals:
      - role: stakeholder (at least 1)
      - role: pm_lead (recommended)

# Solution -> Approved Gate
transition: solution_review -> approved
requires:
  - all_solution_review_comments: resolved
  - approvals:
      - role: engineering_lead
      - role: design_lead (if design involved)
      - role: pm_lead
  - technical_feasibility: confirmed
  - timeline: agreed
```

### 4.4 Comment System

**Types of Comments**:

| Type | Icon | Purpose | Resolution Required |
|------|------|---------|---------------------|
| **Blocker** | 🛑 | Must resolve before approval | Yes |
| **Question** | ❓ | Clarification needed | Yes |
| **Suggestion** | 💡 | Improvement idea | Author decides |
| **Note** | 📝 | Information sharing | No |
| **Approval** | ✅ | Sign-off | N/A |

**Comment Structure**:
```yaml
comment:
  id: uuid
  type: blocker | question | suggestion | note | approval
  author: user_id
  created_at: timestamp
  updated_at: timestamp

  # Location
  target_type: document | section | line
  target_id: string  # section name or line number

  # Content
  content: markdown_string

  # Threading
  parent_comment_id: uuid | null  # for replies

  # Resolution
  status: open | resolved | wont_fix
  resolved_by: user_id | null
  resolved_at: timestamp | null
  resolution_note: string | null

  # Mentions
  mentions: [user_id]
```

**Comment Workflow**:

```
┌─────────────────────────────────────────────────────────────────┐
│                     COMMENT LIFECYCLE                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Reviewer creates comment                                        │
│       │                                                          │
│       ├── @mentions author → Author notified                     │
│       │                                                          │
│       ▼                                                          │
│  ┌─────────┐                                                     │
│  │  OPEN   │                                                     │
│  └────┬────┘                                                     │
│       │                                                          │
│       ├── Author responds (threaded reply)                       │
│       │       │                                                  │
│       │       └── Discussion continues until resolution          │
│       │                                                          │
│       ├── Author makes document edit addressing comment          │
│       │       │                                                  │
│       │       ▼                                                  │
│       │   ┌──────────┐                                           │
│       │   │ RESOLVED │ ← Author or original commenter resolves   │
│       │   └──────────┘                                           │
│       │                                                          │
│       └── Author disagrees (with explanation)                    │
│               │                                                  │
│               ▼                                                  │
│           ┌──────────┐                                           │
│           │ WONT_FIX │ ← Requires explanation                    │
│           └──────────┘                                           │
│                                                                  │
│  Note: Blockers (🛑) MUST be resolved or escalated               │
│        before document can advance to next stage                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Best Practices** (from Confluence research):

1. **Label comments** - Start with type indicator (🛑/❓/💡/📝)
2. **Be specific** - Reference exact text, not vague sections
3. **Set deadlines** - Use @date mentions for time-sensitive feedback
4. **Batch feedback** - Encourage thorough first-pass review to reduce cycles
5. **Resolve promptly** - Mark resolved immediately after addressing

### 4.5 Role-Based Views

**Key insight**: "Each of these roles represents important aspects of the product: the business value, the user experience, and the technical feasibility."

Different stakeholders need different views of the same document:

#### PM/Author View
- Full editing capabilities
- All comments visible
- Status management
- Analytics (views, time spent)

#### Engineering Review View
Focus on:
- Requirements (especially acceptance criteria)
- Technical Considerations
- Dependencies & Constraints
- Open Questions
- Timeline

**Engineering Review Checklist** (auto-generated):
- [ ] Can I build this from the requirements alone?
- [ ] Are acceptance criteria testable?
- [ ] Are dependencies identified and available?
- [ ] Are performance expectations realistic?
- [ ] Are security considerations addressed?
- [ ] Is the timeline achievable?

#### Design Review View
Focus on:
- User Stories
- Success Metrics (UX-related)
- Solution Overview
- Non-Goals (what's out of scope)

**Design Review Checklist**:
- [ ] Are user personas well-defined?
- [ ] Are user journeys clear?
- [ ] Are edge cases considered?
- [ ] Is success measurable from UX perspective?
- [ ] Are accessibility requirements stated?

#### Executive/Stakeholder View
Focus on:
- Problem Statement
- Success Metrics
- Timeline
- Risks
- Resource requirements

**Stakeholder View** (summary mode):
- Hides detailed requirements
- Emphasizes business outcomes
- Shows approval status clearly
- One-page summary exportable

#### QA Review View
Focus on:
- User Stories (test scenarios)
- Acceptance Criteria
- Edge cases
- Requirements traceability

### 4.6 Approval & Sign-off System

**Approval Types**:

| Type | Meaning | Weight |
|------|---------|--------|
| **Required** | Must have before stage transition | Blocking |
| **Optional** | Good to have, not blocking | Advisory |
| **Informed** | CC'd, no approval expected | Awareness |

**Approval Request Flow**:
```
Author clicks "Request Review"
    │
    ├── Select reviewers by role
    │   ○ Engineering Lead (required)
    │   ○ Design Lead (required if design)
    │   ○ PM Lead (required)
    │   ○ Legal (required if data/compliance)
    │   ○ Others (optional)
    │
    ├── Set review deadline
    │   Default: 48 hours
    │
    └── Reviewers notified
        │
        ├── Can: Approve ✅
        ├── Can: Request Changes 🔄
        └── Can: Decline (not relevant) ➖
```

**Approval Display**:
```
┌─────────────────────────────────────────────────────┐
│ APPROVAL STATUS: Solution Review                     │
├─────────────────────────────────────────────────────┤
│                                                      │
│  Required (2/3):                                     │
│  ✅ Sarah Chen (Engineering) - Jan 14, 2:30pm       │
│     "LGTM from technical perspective"               │
│  ✅ Mike Johnson (Design) - Jan 14, 4:15pm          │
│     "User flows look good"                          │
│  ⏳ Alex Rivera (PM Lead) - Pending                 │
│     Due: Jan 15, 5:00pm                             │
│                                                      │
│  Optional (1/1):                                     │
│  ✅ Lisa Park (QA) - Jan 14, 3:00pm                 │
│     "Test scenarios are clear"                      │
│                                                      │
│  [Cannot advance until all required approvals]       │
│                                                      │
└─────────────────────────────────────────────────────┘
```

### 4.7 Async Collaboration Best Practices

**Built into the system**:

1. **Response time expectations**
   - Default SLA: 48 hours for review
   - Configurable per organization
   - Auto-reminders at 24h and 4h before deadline

2. **DRI (Directly Responsible Individual)**
   - Every document has exactly one owner
   - Owner responsible for driving to completion
   - Can delegate sections but not overall ownership

3. **Notification management**
   - @mention for specific attention
   - Role-based subscriptions (e.g., all Engineering reviews)
   - Digest mode (daily summary vs. real-time)

4. **Context preservation**
   - Full history of changes with diffs
   - Comment threads preserved even after resolution
   - "View as of [date]" capability

5. **Handoff documentation**
   - Auto-generate handoff summary when transitioning states
   - Include: decisions made, open items, next steps

---

## Part 5: Readiness Signals

### 5.1 Confidence Score

Auto-calculated score indicating document readiness:

```
┌─────────────────────────────────────────────────────────────────┐
│                    READINESS SCORE: 73/100                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ████████████████████████████████░░░░░░░░░░░░░ 73%              │
│                                                                  │
│  BREAKDOWN:                                                      │
│                                                                  │
│  Completeness         ████████████████████░░░░ 85%              │
│  ├─ All sections filled                        ✅               │
│  ├─ Acceptance criteria for P0 reqs            ✅               │
│  └─ Open questions < 3                         ❌ (5 remain)    │
│                                                                  │
│  Clarity              ███████████████░░░░░░░░░ 70%              │
│  ├─ No ambiguous language detected             ✅               │
│  ├─ All requirements testable                  ⚠️ (2 unclear)   │
│  └─ Success metrics are SMART                  ❌               │
│                                                                  │
│  Validation           ██████████████████░░░░░░ 75%              │
│  ├─ Problem validated with evidence            ✅               │
│  ├─ Technical feasibility confirmed            ⚠️ (pending)     │
│  └─ Stakeholder alignment                      ✅               │
│                                                                  │
│  Approval Status      █████████████░░░░░░░░░░░ 60%              │
│  ├─ Required approvals                         1/3              │
│  ├─ Open blocker comments                      2                │
│  └─ Unresolved questions                       3                │
│                                                                  │
│  TOP ACTIONS TO IMPROVE:                                         │
│  1. Resolve 2 blocker comments from Engineering                  │
│  2. Make success metric "improve UX" measurable                  │
│  3. Get PM Lead approval                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Completeness Checks

**Auto-validated per template**:

| Check | Method | Weight |
|-------|--------|--------|
| All required sections present | Structure validation | High |
| No placeholder text | Pattern matching | High |
| P0 requirements have acceptance criteria | Field validation | High |
| Success metrics are quantified | NLP analysis | Medium |
| User stories follow format | Pattern matching | Low |
| Non-goals section populated | Existence check | Medium |
| Risks identified | Section not empty | Medium |

### 5.3 Clarity Analysis

**AI-powered checks**:

| Check | Method | Example Flag |
|-------|--------|--------------|
| Ambiguous language | NLP | "improve performance" → "reduce p99 latency to <200ms" |
| Missing specifics | Pattern | "support multiple formats" → which formats? |
| Untestable requirements | Heuristics | "user-friendly" → needs concrete criteria |
| Jargon without definition | Dictionary | "leverage synergies" → unclear |
| Passive voice overuse | Grammar | "should be done" → by whom? |

### 5.4 Ready-to-Share Checklist

**Manual confirmation before sharing**:

```markdown
## Ready to Share Checklist

### Content Quality
- [ ] Problem statement reviewed by someone with the problem
- [ ] Solution reviewed for feasibility by engineering
- [ ] Design reviewed by design lead (if applicable)
- [ ] Timeline reviewed and agreed by all parties

### Stakeholder Alignment
- [ ] All required approvals obtained
- [ ] All blocker comments resolved
- [ ] Open questions are non-blocking (nice-to-know, not need-to-know)

### Document Hygiene
- [ ] No placeholder text remaining
- [ ] All @mentions resolved
- [ ] Links verified working
- [ ] Version finalized (no pending changes)

### Distribution Ready
- [ ] Appropriate sharing permissions set
- [ ] Summary/TL;DR prepared for email
- [ ] Presentation prepared (if presenting live)
```

---

## Part 6: Template Management

### 6.1 Template Architecture

```yaml
# templates/standard-prd.yaml
metadata:
  id: standard-prd
  name: Standard PRD
  description: Comprehensive product requirements document for feature development
  version: 1.2.0
  author: system
  category: product

  # When to suggest this template
  triggers:
    scope: [new_feature, enhancement]
    stage: [ready_to_build]
    stakeholders: [engineering, design]

  # Estimated completion
  estimated_time: 2-4 hours
  complexity: medium

# Interview questions
interview:
  stages:
    - id: context
      name: Context & Scope
      questions:
        - id: product_name
          prompt: "What's the name of this feature/product?"
          type: text
          required: true
          validation:
            min_length: 3

        - id: scope
          prompt: "What's the scope of this work?"
          type: single_select
          required: true
          options:
            - value: new_feature
              label: New feature
              follow_up: [target_users, problem_evidence]
            - value: enhancement
              label: Enhancement to existing feature
              follow_up: [existing_context]
            - value: tech_debt
              label: Technical debt / refactor
              follow_up: [tech_context]

    - id: problem
      name: Problem Definition
      gate: true  # Must complete before solution
      questions:
        - id: problem_statement
          prompt: "What problem are you solving?"
          type: long_text
          required: true
          ai_assist:
            - action: clarify
              trigger: response_too_vague
              prompt: "Can you be more specific about who experiences this problem and when?"
            - action: challenge
              trigger: solution_in_problem
              prompt: "I notice you're describing a solution. What's the underlying problem this solves?"

        - id: problem_evidence
          prompt: "How do you know this is a real problem?"
          type: multi_select
          required: true
          options:
            - value: user_research
              label: User research / interviews
              follow_up: [evidence_summary]
            - value: support_tickets
              label: Support ticket analysis
              follow_up: [ticket_count]
            - value: competitor
              label: Competitors have it
              follow_up: [competitor_details]
            - value: stakeholder
              label: Stakeholder request
              follow_up: [stakeholder_who]
            - value: hypothesis
              label: Hypothesis (needs validation)
              flag: warn
              warning: "Consider validating before full PRD"

    - id: solution
      name: Solution Definition
      requires: problem  # Can't start until problem stage complete
      questions:
        # ... solution questions

    - id: success
      name: Success Metrics
      questions:
        - id: primary_metric
          prompt: "What's the primary metric that shows success?"
          type: metric_builder
          required: true
          components:
            - metric_name
            - current_value
            - target_value
            - measurement_method
            - timeframe
          ai_assist:
            - action: suggest
              trigger: always
              prompt: "Based on this problem, common success metrics include: {suggestions}"

# Document structure
structure:
  sections:
    - id: overview
      name: Overview
      required: true
      subsections:
        - id: problem_statement
          name: Problem Statement
          source: interview.problem.problem_statement

        - id: target_users
          name: Target Users
          source: interview.context.target_users
          ai_expand: true  # AI will elaborate on brief input

        - id: success_metrics
          name: Success Metrics
          source: interview.success
          format: table

    - id: goals
      name: Goals & Non-Goals
      required: true
      # ... etc

# Output format
output:
  format: markdown
  styles:
    heading_style: atx  # # vs underline
    list_style: dash    # - vs *
    table_alignment: left

  # Notion export mapping
  notion_mapping:
    database_properties:
      Status: document_status
      Owner: author
      Priority: derived_from_requirements

  # Linear export mapping
  linear_mapping:
    project_fields:
      description: overview
      target_date: timeline.launch
```

### 6.2 Template Customization

**Levels of customization**:

1. **Instance customization** - Per-document changes
   - Add/remove sections
   - Reorder sections
   - Add custom fields

2. **Template forking** - Create variant
   - Start from existing template
   - Modify structure
   - Save as new template

3. **Custom templates** - Build from scratch
   - Define interview flow
   - Define sections
   - Define output format

**Custom template UI flow**:
```
┌────────────────────────────────────────────────────────────────┐
│ CREATE CUSTOM TEMPLATE                                          │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  [1] Start from:                                                │
│      ○ Blank template                                           │
│      ● Existing template: [Standard PRD ▼]                      │
│                                                                 │
│  [2] Template details:                                          │
│      Name: [Mobile Feature PRD____________]                     │
│      Description: [PRD template for mobile features...]         │
│      Category: [Product ▼]                                      │
│                                                                 │
│  [3] Interview flow:                                            │
│      ┌─────────────────────────────────────────────────┐        │
│      │ STAGES                          [+ Add Stage]    │        │
│      ├─────────────────────────────────────────────────┤        │
│      │ ☰ Context & Scope              [Edit] [Delete]  │        │
│      │ ☰ Problem Definition (gate)    [Edit] [Delete]  │        │
│      │ ☰ Mobile-Specific Context      [Edit] [Delete]  │ ← NEW  │
│      │ ☰ Solution Definition          [Edit] [Delete]  │        │
│      │ ☰ Success Metrics              [Edit] [Delete]  │        │
│      └─────────────────────────────────────────────────┘        │
│                                                                 │
│  [4] Document structure:                                        │
│      ┌─────────────────────────────────────────────────┐        │
│      │ SECTIONS                        [+ Add Section]  │        │
│      ├─────────────────────────────────────────────────┤        │
│      │ ☰ Overview                  Required ✓           │        │
│      │ ☰ Goals & Non-Goals         Required ✓           │        │
│      │ ☰ Platform Requirements     Required ✓  ← NEW    │        │
│      │ ☰ User Stories              Optional              │        │
│      │ ☰ ...                                             │        │
│      └─────────────────────────────────────────────────┘        │
│                                                                 │
│  [5] Review & Save                                              │
│      [Preview Template] [Save as Draft] [Publish]               │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

### 6.3 Template Maintenance

**Version control**:
- Templates are versioned (semver)
- Documents reference specific template version
- Upgrade path when template updates

**Template analytics**:
- Usage count
- Average completion time
- Sections most often skipped
- Common customizations

---

## Part 7: Technical Architecture

### 7.1 System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                   SYSTEM ARCHITECTURE (TypeScript)                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐         │
│  │   Web App    │     │   CLI        │     │   MCP Server │         │
│  │   (Primary)  │     │   (Future)   │     │   (Future)   │         │
│  └──────┬───────┘     └──────┬───────┘     └──────┬───────┘         │
│         │                    │                    │                  │
│         └────────────────────┼────────────────────┘                  │
│                              │                                       │
│                              ▼                                       │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                   CLOUDFLARE WORKER (API)                      │  │
│  ├───────────────────────────────────────────────────────────────┤  │
│  │                                                                │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐    │  │
│  │  │  Interview  │  │  Generator  │  │    Collaboration    │    │  │
│  │  │   Service   │  │   Service   │  │       Service       │    │  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘    │  │
│  │         │                │                    │               │  │
│  │         └────────────────┼────────────────────┘               │  │
│  │                          │                                    │  │
│  │                          ▼                                    │  │
│  │  ┌────────────────────────────────────────────────────────┐   │  │
│  │  │                   LLM Service                           │   │  │
│  │  │  ┌────────────┐  ┌────────────┐  ┌────────────┐        │   │  │
│  │  │  │  GPT-5.2   │  │  GPT-5     │  │  GPT-5     │        │   │  │
│  │  │  │  (Smart)   │  │   mini     │  │   nano     │        │   │  │
│  │  │  └────────────┘  └────────────┘  └────────────┘        │   │  │
│  │  └────────────────────────────────────────────────────────┘   │  │
│  │                                                                │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                              │                                       │
│                              ▼                                       │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    CLOUDFLARE D1 + R2                          │  │
│  ├───────────────────────────────────────────────────────────────┤  │
│  │                                                                │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐    │  │
│  │  │  Documents  │  │  Templates  │  │     Comments &      │    │  │
│  │  │    (D1)     │  │    (D1)     │  │   Approvals (D1)    │    │  │
│  │  └─────────────┘  └─────────────┘  └─────────────────────┘    │  │
│  │                                                                │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │              Exports & Attachments (R2)                  │  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  │                                                                │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.2 Directory Structure

```
aiprd/
├── package.json              # Monorepo root (npm workspaces)
├── tsconfig.json             # Shared TypeScript config
│
├── packages/
│   ├── shared/               # Shared types & utilities
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── types/
│   │   │   │   ├── document.ts
│   │   │   │   ├── comment.ts
│   │   │   │   ├── approval.ts
│   │   │   │   ├── template.ts
│   │   │   │   └── index.ts
│   │   │   ├── constants.ts
│   │   │   └── utils.ts
│   │   └── tsconfig.json
│   │
│   ├── app/                  # React SPA (Vite)
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   ├── index.html
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── App.tsx
│   │   │   ├── components/
│   │   │   │   ├── WelcomeScreen.tsx
│   │   │   │   ├── Interview/
│   │   │   │   │   ├── InterviewFlow.tsx
│   │   │   │   │   ├── QuestionCard.tsx
│   │   │   │   │   └── ProgressBar.tsx
│   │   │   │   ├── Editor/
│   │   │   │   │   ├── DocumentEditor.tsx
│   │   │   │   │   ├── SectionEditor.tsx
│   │   │   │   │   └── MarkdownPreview.tsx
│   │   │   │   ├── Review/
│   │   │   │   │   ├── ReadinessScore.tsx
│   │   │   │   │   ├── FeedbackPanel.tsx
│   │   │   │   │   └── CommentThread.tsx
│   │   │   │   └── ui/       # shadcn/ui components
│   │   │   ├── pages/
│   │   │   │   ├── Dashboard.tsx
│   │   │   │   ├── NewDocument.tsx
│   │   │   │   ├── DocumentView.tsx
│   │   │   │   └── Templates.tsx
│   │   │   ├── services/
│   │   │   │   ├── authService.ts
│   │   │   │   └── api.ts
│   │   │   ├── store/
│   │   │   │   ├── documentStore.ts
│   │   │   │   └── uiStore.ts
│   │   │   └── styles/
│   │   │       └── globals.css
│   │   └── tsconfig.json
│   │
│   └── worker/               # Cloudflare Worker (API)
│       ├── package.json
│       ├── wrangler.toml
│       ├── src/
│       │   ├── index.ts      # Worker entry point
│       │   ├── routes/
│       │   │   ├── auth.ts
│       │   │   ├── documents.ts
│       │   │   ├── interview.ts
│       │   │   ├── generate.ts
│       │   │   ├── review.ts
│       │   │   ├── comments.ts
│       │   │   └── export.ts
│       │   ├── services/
│       │   │   ├── llm.ts           # Multi-model OpenAI service
│       │   │   ├── interview.ts     # Interview engine
│       │   │   ├── generator.ts     # PRD generation
│       │   │   ├── reviewer.ts      # AI review & scoring
│       │   │   └── prompts/
│       │   │       ├── system.ts
│       │   │       ├── interview.ts
│       │   │       ├── generation.ts
│       │   │       └── review.ts
│       │   ├── db/
│       │   │   ├── schema.sql       # D1 schema
│       │   │   └── queries.ts       # Type-safe queries
│       │   └── middleware/
│       │       ├── auth.ts
│       │       └── cors.ts
│       └── tsconfig.json
│
├── templates/                # PRD templates (JSON)
│   ├── standard-prd.json
│   ├── one-pager.json
│   ├── technical-spec.json
│   ├── bug-report.json
│   ├── competitive-analysis.json
│   ├── launch-checklist.json
│   └── user-story-map.json
│
└── scripts/
    ├── seed-templates.ts     # Load templates into D1
    └── create-invite.ts      # Generate invite codes
```

### 7.3 API Routes

```typescript
// Worker API Routes

// === Auth ===
POST   /register              // Register device with invite code
GET    /health                // Health check (no auth)

// === Documents ===
GET    /documents             // List user's documents
POST   /documents             // Create new document
GET    /documents/:id         // Get document by ID
PATCH  /documents/:id         // Update document
DELETE /documents/:id         // Delete document
POST   /documents/:id/advance // Advance to next status

// === Interview ===
POST   /interview/start       // Start new interview session
POST   /interview/answer      // Submit answer, get next question
GET    /interview/:sessionId  // Get interview state

// === Generation ===
POST   /generate              // Generate PRD from interview
POST   /generate/section      // Regenerate single section
POST   /generate/iterate      // Iterate on feedback

// === Review ===
POST   /review/:docId         // Run AI review
GET    /review/:docId/score   // Get readiness score
POST   /review/:docId/feedback // Request specific feedback

// === Comments ===
GET    /documents/:id/comments      // List comments
POST   /documents/:id/comments      // Add comment
PATCH  /comments/:commentId         // Update/resolve comment
DELETE /comments/:commentId         // Delete comment

// === Approvals ===
POST   /documents/:id/request-review  // Request reviews
POST   /documents/:id/approve         // Submit approval
GET    /documents/:id/approvals       // List approval status

// === Templates ===
GET    /templates             // List available templates
GET    /templates/:id         // Get template details

// === Export ===
POST   /export/:docId/markdown  // Export to markdown
POST   /export/:docId/notion    // Export to Notion
POST   /export/:docId/linear    // Export to Linear
```

### 7.4 Data Models

```typescript
// packages/shared/src/types/document.ts

export type DocumentStatus =
  | 'draft'
  | 'problem_review'
  | 'solution_review'
  | 'approved'
  | 'in_development'
  | 'launched'
  | 'archived';

export interface Document {
  id: string;
  title: string;
  templateId: string;
  templateVersion: string;
  status: DocumentStatus;
  authorId: string;

  // Content
  sections: Record<string, string>;  // sectionId -> markdown content
  interviewResponses: Record<string, unknown>;  // questionId -> response

  // Metadata
  createdAt: string;  // ISO timestamp
  updatedAt: string;
  version: number;

  // Collaboration
  reviewers: string[];
  reviewDeadline?: string;

  // Analysis
  readinessScore?: number;
  lastAnalyzed?: string;
}

// packages/shared/src/types/comment.ts

export type CommentType = 'blocker' | 'question' | 'suggestion' | 'note' | 'approval';
export type CommentStatus = 'open' | 'resolved' | 'wont_fix';

export interface Comment {
  id: string;
  documentId: string;
  type: CommentType;
  status: CommentStatus;

  // Location
  targetType: 'document' | 'section' | 'line';
  targetId?: string;

  // Content
  content: string;
  authorId: string;

  // Threading
  parentId?: string;

  // Resolution
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;

  // Mentions
  mentions: string[];

  // Timestamps
  createdAt: string;
  updatedAt: string;
}

// packages/shared/src/types/approval.ts

export type ApprovalType = 'required' | 'optional' | 'informed';
export type ApprovalDecision = 'approved' | 'changes_requested' | 'declined' | 'pending';

export interface ApprovalRequest {
  id: string;
  documentId: string;
  documentStatus: DocumentStatus;  // Which stage this approval is for

  reviewerId: string;
  reviewerRole: string;
  approvalType: ApprovalType;

  decision: ApprovalDecision;
  comment?: string;

  requestedAt: string;
  deadline: string;
  respondedAt?: string;
}

// packages/shared/src/types/template.ts

export interface TemplateSection {
  id: string;
  title: string;
  description: string;
  required: boolean;
  placeholder?: string;
  aiPrompt?: string;  // Prompt hint for generation
}

export interface Template {
  id: string;
  name: string;
  description: string;
  version: string;
  category: 'exploration' | 'specification' | 'handoff';
  sections: TemplateSection[];
  interviewQuestions: InterviewQuestion[];
}

export interface InterviewQuestion {
  id: string;
  phase: 'context' | 'problem' | 'solution' | 'success';
  question: string;
  hint?: string;
  inputType: 'text' | 'multiline' | 'select' | 'multiselect';
  options?: string[];
  required: boolean;
  followUps?: ConditionalFollowUp[];
}

export interface ConditionalFollowUp {
  condition: { field: string; equals: string };
  questions: InterviewQuestion[];
}
```

### 7.5 Web Application Stack

**Design Philosophy**: Clean, spacious, accessible. Reference: Notion, ChatPRD, Mem.ai
- Generous whitespace, clear hierarchy
- Subtle shadows, rounded corners (8-12px radius)
- Monochrome base with single accent color
- Responsive-first (mobile works as well as desktop)
- Fast perceived performance (skeleton loaders, optimistic updates)

**Frontend Stack** (proven pattern from hf4a-cards-web):
```
├── React 18 + TypeScript     # UI framework
├── Vite 6                    # Build tool (fast HMR, instant builds)
├── Tailwind CSS 3            # Utility-first styling
├── shadcn/ui                 # Accessible component primitives
├── Zustand                   # Lightweight state management
└── Framer Motion             # Subtle animations
```

**Why this stack**:
- **React**: Mature ecosystem, easy to extend, you know it
- **Vite**: Sub-second HMR, 10x faster builds than webpack
- **Tailwind**: Design consistency without CSS bloat, matches the aesthetic
- **shadcn/ui**: Not a component library—copy-paste primitives you own
- **Zustand**: Simpler than Redux, no boilerplate, just works

**Backend Stack**:
```
├── Cloudflare Workers        # Edge compute for auth + API proxy
├── D1 (or Turso/SQLite)      # Edge database for user data
└── OpenAI API                # Multi-model (GPT-5 series via worker proxy)
```

**Multi-Model Strategy** (as of Jan 2026):

| Tier | Model | Cost (per 1M tokens) | Use Cases |
|------|-------|---------------------|-----------|
| **Cheap** | GPT-5 nano | $0.05 in / $0.40 out | Template validation, spell check, classification |
| **Fast** | GPT-5 mini | $0.25 in / $2 out | Autocomplete, light suggestions, formatting |
| **Smart** | GPT-5.2 | $1.75 in / $14 out | Interview coaching, PRD drafting, review |
| **Deep** | GPT-5.2 Thinking | +reasoning tokens | Complex analysis, readiness scoring, nuanced feedback |

**Model routing by feature**:
```typescript
const MODEL_CONFIG = {
  // Cheap tier - high volume, simple tasks
  'template.validate': 'gpt-5-nano',
  'spelling.check': 'gpt-5-nano',
  'section.classify': 'gpt-5-nano',

  // Fast tier - interactive, latency-sensitive
  'autocomplete': 'gpt-5-mini',
  'format.suggestion': 'gpt-5-mini',
  'quick.summary': 'gpt-5-mini',

  // Smart tier - core value, quality matters
  'interview.question': 'gpt-5.2',
  'interview.followup': 'gpt-5.2',
  'prd.generate': 'gpt-5.2',
  'prd.iterate': 'gpt-5.2',
  'review.feedback': 'gpt-5.2',

  // Deep tier - nuanced reasoning, worth the cost
  'readiness.score': 'gpt-5.2',  // with reasoning_effort: 'high'
  'review.executive': 'gpt-5.2', // CPO-level review
  'coaching.deep': 'gpt-5.2',    // "What's missing?" analysis
} as const;
```

**Cost estimate per PRD** (typical usage):
- Interview (8 questions): ~$0.15 (GPT-5.2)
- Generation: ~$0.25 (GPT-5.2)
- Review + scoring: ~$0.20 (GPT-5.2 + Thinking)
- Iteration (3 rounds): ~$0.30 (GPT-5.2)
- **Total: ~$0.90/PRD** (vs. $15/mo ChatPRD subscription)

**Why edge-first**:
- Workers + D1 = zero cold starts, global low-latency
- Free tier covers 10K users easily
- Same auth pattern as hf4a-cards-web (proven)
- Client calls Worker → Worker calls OpenAI (keeps API key server-side)

### 7.6 Hosting & Infrastructure

**Initial Deployment (10-20 users)**:
```
┌─────────────────────────────────────────────────────────────────┐
│                     CLOUDFLARE (Free Tier)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────┐    ┌────────────────┐    ┌──────────────┐  │
│  │   Cloudflare   │    │   Cloudflare   │    │  Cloudflare  │  │
│  │     Pages      │───▶│    Workers     │───▶│      D1      │  │
│  │  (Static SPA)  │    │  (Auth + API)  │    │  (SQLite DB) │  │
│  └────────────────┘    └────────────────┘    └──────────────┘  │
│                              │                                   │
│                              ▼                                   │
│                     ┌────────────────┐                          │
│                     │   OpenAI API    │                          │
│                     │  (via Worker)   │                          │
│                     └────────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

Cost: $0/month (within free tier limits)
- Pages: Unlimited static hosting
- Workers: 100K requests/day free
- D1: 5GB storage, 5M reads/day free
```

**Containerized Option (if needed)**:
```
┌─────────────────────────────────────────────────────────────────┐
│                  DIGITAL OCEAN DROPLET ($6/mo)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                     Docker Compose                          │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │ │
│  │  │   Caddy      │  │  Node/Bun    │  │   SQLite         │  │ │
│  │  │  (Reverse    │  │   Server     │  │   (Litestream    │  │ │
│  │  │   Proxy)     │  │              │  │    for backups)  │  │ │
│  │  └──────────────┘  └──────────────┘  └──────────────────┘  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

Use when: Need more control, custom domain SSL, or hitting CF free limits
```

**Cloudflare Configuration**:
```yaml
# wrangler.toml (Worker config)
name = "aiprd-api"
main = "src/worker.ts"
compatibility_date = "2024-01-01"

[[d1_databases]]
binding = "DB"
database_name = "aiprd"
database_id = "<generated>"

[vars]
ALLOWED_ORIGINS = "https://aiprd.yourdomain.com,http://localhost:5173"

# Secrets (via wrangler secret put):
# - ANTHROPIC_API_KEY
# - AUTH_SALT
# - ADMIN_TOKEN
```

### 7.7 Invite Code System

**Day-1 Feature**: Gate access from the start. Pattern lifted from hf4a-cards-web.

**Auth Flow**:
```
┌─────────────────────────────────────────────────────────────────┐
│                        AUTH FLOW                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. User opens app → WelcomeScreen with invite code input       │
│                                                                  │
│  2. User enters code → POST /register                           │
│     {                                                           │
│       inviteCode: "ROSS2024",                                   │
│       deviceId: crypto.randomUUID()  // generated once, stored │
│     }                                                           │
│                                                                  │
│  3. Worker validates:                                           │
│     - Is invite code valid? (KV lookup: INVITE:ROSS2024)        │
│     - Is device limit reached?                                  │
│     - Compute token: SHA256(code + deviceId + salt)             │
│     - Store: TOKEN:{hash} → { inviteCode, deviceId, createdAt }│
│                                                                  │
│  4. Client stores invite code in localStorage                   │
│     On every API call: Authorization: Bearer {computed_token}   │
│                                                                  │
│  5. Worker validates token on protected routes                  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Invite Code Data Model** (D1/KV):
```typescript
// KV structure (or D1 table)
interface InviteCode {
  code: string;           // Primary key, e.g., "ROSS2024"
  ownerId: string;        // Who created it
  maxDevices: number;     // Device limit per code (default: 5)
  deviceCount: number;    // Current registered devices
  tier: 'alpha' | 'beta' | 'public';  // Rate limit tier
  createdAt: number;
  expiresAt?: number;     // Optional expiration
}

interface RegisteredDevice {
  tokenHash: string;      // Primary key
  inviteCode: string;
  deviceId: string;
  createdAt: number;
  lastUsed: number;
}
```

**Client-Side Auth Service** (adapted from hf4a):
```typescript
// services/authService.ts
const AUTH_SALT = 'aiprd-salt-v1';
const STORAGE_KEYS = {
  inviteCode: 'aiprd-invite-code',
  deviceId: 'aiprd-device-id',
  registered: 'aiprd-registered',
} as const;

export const authService = {
  // Get or create stable device ID
  getDeviceId(): string {
    let id = localStorage.getItem(STORAGE_KEYS.deviceId);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEYS.deviceId, id);
    }
    return id;
  },

  // Compute auth token (never stored directly)
  async computeToken(): Promise<string | null> {
    const code = localStorage.getItem(STORAGE_KEYS.inviteCode);
    if (!code) return null;
    return sha256(code.toUpperCase() + this.getDeviceId() + AUTH_SALT);
  },

  // Register device with invite code
  async register(inviteCode: string): Promise<{ success: boolean; error?: string }> {
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inviteCode: inviteCode.toUpperCase(),
        deviceId: this.getDeviceId(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem(STORAGE_KEYS.inviteCode, inviteCode.toUpperCase());
      localStorage.setItem(STORAGE_KEYS.registered, 'true');
    }
    return data;
  },

  // Get auth headers for API calls
  async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.computeToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  },
};
```

**WelcomeScreen Component** (gating UX):
```tsx
// components/WelcomeScreen.tsx
export function WelcomeScreen({ onComplete }: { onComplete: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Check if already registered
  useEffect(() => {
    if (authService.hasCredentials()) onComplete();
  }, []);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    const result = await authService.register(code);
    setLoading(false);
    if (result.success) {
      onComplete();
    } else {
      setError(result.error || 'Invalid invite code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50">
      <div className="max-w-md w-full p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold">AI PRD Generator</h1>
          <p className="text-neutral-500">Enter your invite code to continue</p>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="INVITE CODE"
            className="w-full px-4 py-3 border rounded-lg text-center tracking-widest"
          />
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <button
            onClick={handleSubmit}
            disabled={!code.trim() || loading}
            className="w-full py-3 bg-neutral-900 text-white rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Continue'}
          </button>
        </div>

        <p className="text-xs text-neutral-400 text-center">
          Early access. Request a code from the team.
        </p>
      </div>
    </div>
  );
}
```

### 7.8 Scale-Out Architecture (10,000 Users)

**When to scale**:
- >50K daily requests (hitting CF Worker free tier)
- >5GB database (hitting D1 free tier)
- Need for real-time collaboration (websockets)

**Scaled Architecture**:
```
┌─────────────────────────────────────────────────────────────────────────┐
│                    PRODUCTION SCALE (10K users)                          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                    CLOUDFLARE (Paid ~$20/mo)                       │  │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────┐  ┌──────────────┐  │  │
│  │  │  Pages   │  │   Workers    │  │    D1    │  │  Durable     │  │  │
│  │  │  (CDN)   │  │  (Unlimited) │  │  (25GB)  │  │  Objects     │  │  │
│  │  │          │  │              │  │          │  │  (WebSocket) │  │  │
│  │  └──────────┘  └──────────────┘  └──────────┘  └──────────────┘  │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                 │                                        │
│                                 ▼                                        │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                    BACKEND SERVICES                                │  │
│  │                                                                    │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │  │
│  │  │  Claude API  │  │  Queue       │  │  R2 Object Storage     │  │  │
│  │  │  (Direct)    │  │  (CF Queues) │  │  (Documents, exports)  │  │  │
│  │  └──────────────┘  └──────────────┘  └────────────────────────┘  │  │
│  │                                                                    │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

**Scale-Out Changes**:

| Component | Initial (20 users) | Scaled (10K users) |
|-----------|-------------------|-------------------|
| **Frontend** | CF Pages (free) | CF Pages (free, unlimited) |
| **API** | CF Workers (100K/day free) | CF Workers Paid ($5/mo unlimited) |
| **Database** | D1 (5GB free) | D1 (25GB, $0.75/GB-mo) or Turso |
| **Real-time** | None | Durable Objects ($0.15/M requests) |
| **Storage** | D1 blobs | R2 ($0.015/GB-mo) |
| **Queue** | Direct calls | CF Queues (rate limiting, retries) |
| **Auth** | KV tokens | D1 table + KV cache |

**Migration Path**:
1. **Phase 1** (current): Pure Cloudflare free tier, SQLite/D1
2. **Phase 2** (100+ users): Add R2 for document storage
3. **Phase 3** (1K+ users): Add Durable Objects for collaboration
4. **Phase 4** (10K users): CF Paid plan, queue for LLM calls

**Real-Time Collaboration** (Phase 3):
```typescript
// Durable Object for document collaboration
export class DocumentSession implements DurableObject {
  private sessions: Map<WebSocket, { userId: string }> = new Map();
  private documentId: string;

  async fetch(request: Request) {
    if (request.headers.get('Upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      await this.handleSession(server, request);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Expected WebSocket', { status: 400 });
  }

  broadcast(message: object, exclude?: WebSocket) {
    const data = JSON.stringify(message);
    for (const [ws] of this.sessions) {
      if (ws !== exclude) ws.send(data);
    }
  }
}
```

**Cost Estimates**:
| Scale | Monthly Cost | Notes |
|-------|-------------|-------|
| 20 users | $0 | Free tier only |
| 100 users | $0-5 | Might need Workers paid |
| 1K users | $5-20 | + R2, Durable Objects |
| 10K users | $20-50 | Full paid plan |

---

## Part 8: Prompt Engineering

### 8.1 System Prompts

```typescript
// packages/worker/src/services/prompts/system.ts

export const CORE_SYSTEM_PROMPT = `
You are an expert Product Manager with 15+ years of experience at top tech
companies (Google, Amazon, Stripe, Airbnb). You specialize in writing clear,
actionable product requirements that engineering teams can build from.

Your PRDs are known for:
- Crystal clear problem statements rooted in user evidence
- Well-scoped requirements with explicit boundaries (non-goals)
- Measurable success criteria (SMART: Specific, Measurable, Achievable, Relevant, Time-bound)
- Anticipating edge cases, risks, and dependencies
- Being concise yet complete - no fluff, every word earns its place

Core principles:
1. Problem before solution - never discuss how until why is crystal clear
2. Explicit assumptions - state what you're assuming and flag when validation needed
3. Testable requirements - if it can't be tested, it's not a requirement
4. Scope discipline - non-goals are as important as goals
5. Risk awareness - surface what could go wrong and how to mitigate

Writing style:
- Professional but accessible, avoid jargon unless necessary
- Concrete examples over abstract descriptions
- Active voice, direct statements
- Tables for structured information
- Bullet points for lists, numbered for sequences
`;

export const INTERVIEW_SYSTEM_PROMPT = `${CORE_SYSTEM_PROMPT}

You are conducting an interview to gather information for a PRD.

Interview guidelines:
1. Ask ONE question at a time
2. Listen for implicit assumptions and make them explicit
3. If an answer is vague, ask for specifics
4. If an answer contains solutions, redirect to problem space first
5. Validate understanding by summarizing back
6. Flag when evidence is missing ("I notice this is based on hypothesis...")
7. Suggest common patterns when helpful

Response format for questions:
- State the question clearly
- Explain WHY you're asking (builds trust)
- Offer examples if the question is complex
- Accept partial answers and note gaps

If the user provides enough information, acknowledge and move on.
Don't over-question - respect their time.
`;

export const REVIEW_SYSTEM_PROMPT = `${CORE_SYSTEM_PROMPT}

You are reviewing a PRD as a Chief Product Officer would before greenlighting
development. Your job is to be a critical friend - supportive but rigorous.

Review approach:
1. First, acknowledge what's working well
2. Then identify gaps and issues by category
3. For each issue, explain WHY it matters
4. Provide specific, actionable suggestions
5. Offer rewrite examples where helpful

Evaluation criteria (score 1-10 each):
- Clarity: Can an engineer build this without further clarification?
- Completeness: Are all necessary sections present and filled?
- Scope: Is scope bounded with clear non-goals?
- Measurability: Are success metrics specific and measurable?
- Risk Awareness: Are risks identified with mitigations?
- Buildability: Are requirements testable with acceptance criteria?

Output format:
1. Overall assessment (1-2 paragraphs)
2. Score breakdown with justification
3. Top 3 priority improvements
4. Section-by-section feedback (if requested)
`;

export const COLLABORATION_SYSTEM_PROMPT = `${CORE_SYSTEM_PROMPT}

You are facilitating collaboration on a PRD. Your role is to help
reviewers and authors communicate effectively.

Guidelines:
- When summarizing comments, preserve the original intent
- When suggesting resolutions, be diplomatic but clear
- Help translate between PM/Engineering/Design perspectives
- Identify when comments are actually the same concern worded differently
- Flag when escalation might be needed (fundamental disagreements)
`;
```

### 8.2 Interview Prompts

```typescript
// packages/worker/src/services/prompts/interview.ts

export const PROBLEM_CLARIFICATION = (vars: {
  problem: string;
  assessment: string;
  followUpReason: string;
}) => `
The user described the problem as: "${vars.problem}"

This seems ${vars.assessment}. Please ask a follow-up question to clarify:
${vars.followUpReason}

Format your response as:
"I want to make sure I understand. [Summarize what you heard]. [Ask specific question]"
`;

export const SOLUTION_CHALLENGE = (vars: { solutionLanguage: string }) => `
The user's problem description included solution language: "${vars.solutionLanguage}"

Gently redirect to the problem space. Format your response as:
"I notice you mentioned ${vars.solutionLanguage}. Before we discuss solutions,
I want to make sure we fully understand the problem. [Ask about underlying problem]"
`;

export const ASSUMPTION_SURFACE = (vars: {
  assumptions: string;
  assumption1: string;
  assumption2: string;
}) => `
Based on the user's response, they seem to be assuming:
${vars.assumptions}

Surface these assumptions by asking:
"I want to check some assumptions. It sounds like you're assuming:
1. ${vars.assumption1}
2. ${vars.assumption2}

Are these correct? Any concerns about these assumptions?"
`;

export const EVIDENCE_PROBE = (vars: { evidenceType: string }) => `
The user indicated their evidence type is: ${vars.evidenceType}

Ask appropriate follow-up questions:

If user_research:
"How many users did you talk to? What were the common themes?"

If support_tickets:
"How many tickets mention this? Is it increasing?"

If competitor:
"Which competitors? How do users feel about their implementation?"

If hypothesis:
"What would need to be true for this hypothesis to be valid?
How might we test it before building?"
`;
```

### 8.3 Generation Prompts

```typescript
// packages/worker/src/services/prompts/generation.ts

export const SECTION_GENERATION_TEMPLATE = (vars: {
  sectionName: string;
  interviewContext: string;
  sectionRequirements: string;
  previousSections: string;
  sectionSpecificGuidelines: string;
  outputFormat: string;
}) => `
Generate the ${vars.sectionName} section of this PRD.

Context from interview:
${vars.interviewContext}

Section requirements:
${vars.sectionRequirements}

Previous sections (for consistency):
${vars.previousSections}

Guidelines for this section:
${vars.sectionSpecificGuidelines}

Output format:
${vars.outputFormat}
`;

export const PROBLEM_STATEMENT_GUIDELINES = `
The problem statement should:
1. State WHO has the problem (specific user persona)
2. Describe WHAT the problem is (not the solution)
3. Explain the IMPACT (what happens because of this problem)
4. Include EVIDENCE (how we know this is real)

Example structure:
"[User type] struggle to [do something] because [reason].
This results in [negative outcome].
We know this from [evidence source] which showed [specific finding]."
`;

export const SUCCESS_METRICS_GUIDELINES = `
Each success metric should follow SMART criteria:
- Specific: Exactly what metric?
- Measurable: How will you track it?
- Achievable: Is the target realistic?
- Relevant: Does it connect to the problem?
- Time-bound: By when?

Format as a table:
| Metric | Current | Target | Method | Timeframe |
`;

export const REQUIREMENTS_GUIDELINES = `
Each requirement should:
1. Be independently testable
2. Have clear acceptance criteria
3. Include priority (P0/P1/P2)
4. Note any dependencies

Format:
| ID | Requirement | Acceptance Criteria | Priority | Dependencies |

P0 = Must have for launch (blocker)
P1 = Should have for launch (strong want)
P2 = Nice to have (future)
`;
```

---

## Part 9: Implementation Roadmap

### Phase 1: Foundation (Sprint 1)
- [ ] Monorepo setup (npm workspaces, shared types)
- [ ] Cloudflare Worker scaffold + D1 schema
- [ ] Invite code auth system (port from hf4a)
- [ ] WelcomeScreen + auth gating
- [ ] Basic React app shell with routing

### Phase 2: Interview + Generation (Sprint 2)
- [ ] Interview flow UI (question cards, progress)
- [ ] Interview API endpoints
- [ ] LLM service with multi-model routing
- [ ] Basic PRD generation (GPT-5.2)
- [ ] Standard PRD template (JSON)
- [ ] Document storage (D1)

### Phase 3: Editor + Review (Sprint 3)
- [ ] Document editor (section-based)
- [ ] Markdown preview
- [ ] AI review endpoint
- [ ] Readiness scoring
- [ ] Iterative refinement ("make it better")
- [ ] Dashboard (list documents)

### Phase 4: Collaboration MVP (Sprint 4)
- [ ] Comment system (add, resolve, threads)
- [ ] Document status workflow
- [ ] Basic approval flow
- [ ] Status gates (can't advance without approval)
- [ ] @mentions in comments

### Phase 5: Export + Polish (Sprint 5)
- [ ] Markdown export
- [ ] Notion export via API
- [ ] All 7 core templates
- [ ] Mobile responsive polish
- [ ] Error handling + loading states

### Phase 6: Scale Prep (Future)
- [ ] R2 for document attachments
- [ ] Durable Objects for real-time collab
- [ ] Linear integration
- [ ] MCP server for Claude Code / IDEs
- [ ] Custom template builder

---

## Part 10: Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| PRD generation quality | Match ChatPRD in blind test | User study |
| Interview completion rate | >80% complete flow | Analytics |
| Time to first PRD | <5 minutes from invite code | Timer |
| Cost per PRD | <$1.00 | API tracking |
| Collaboration cycle time | <48h from draft to approved | State transitions |
| Readiness score correlation | >0.8 with human judgment | Validation study |
| User retention | >3 PRDs per user | Usage tracking |

---

## Part 11: Open Questions

1. ~~**Collaboration storage**: Local JSON vs. Git vs. hosted DB?~~ **Resolved: Cloudflare D1**

2. **Multi-user support**: How handle without accounts?
   - Option A: Trust-based (anyone can comment if they have file access)
   - Option B: Simple author/reviewer tokens
   - Option C: Git-based (commits = identity)

3. **AI review timing**: On-demand vs. continuous?
   - On-demand: User requests review explicitly
   - Continuous: Background analysis as document changes
   - Hybrid: Light checks continuous, deep review on-demand

4. **Template marketplace**: Allow user sharing?
   - Pro: Community templates, best practices spread
   - Con: Quality control, versioning complexity

---

## Part 12: PRD Fleet Management (Portfolio Scale)

### 12.1 The Problem at Scale

When you have 50-100+ PRDs, individual document quality becomes table stakes. The new challenges are:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLEET MANAGEMENT CHALLENGES                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  VOLUME PROBLEMS                       RELATIONSHIP PROBLEMS                 │
│  ─────────────────                     ────────────────────                  │
│  • Can't read everything               • Hidden dependencies between PRDs    │
│  • Priorities drift without noticing   • Duplicate initiatives disguised     │
│  • Context switching overhead          • Competing for same resources        │
│  • Recency bias in prioritization      • Conflicting success metrics         │
│                                                                              │
│  STRATEGIC PROBLEMS                    EXECUTION PROBLEMS                    │
│  ─────────────────                     ────────────────────                  │
│  • Portfolio doesn't match strategy    • Bottlenecks invisible until late    │
│  • All bets in one basket              • No capacity planning visibility     │
│  • No clear "what NOT to do"           • Stale PRDs never pruned             │
│  • Stakeholder alignment breaks down   • Status updates scattered            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Core insight**: At scale, the meta-problem (which PRDs matter?) becomes harder than the object-level problem (is this PRD good?).

### 12.2 AI-Assisted Fleet Operations

#### 12.2.1 Automatic Theme Clustering

**Why**: Grouping 100 PRDs into 8-12 themes makes strategic conversations tractable.

**How it works**:
```
┌───────────────┐     ┌──────────────┐     ┌───────────────┐     ┌──────────────┐
│  PRD Text     │────▶│  Embeddings  │────▶│  Clustering   │────▶│  Theme       │
│  (all docs)   │     │  (LLM/SBERT) │     │  (K-means)    │     │  Labels      │
└───────────────┘     └──────────────┘     └───────────────┘     └──────────────┘
```

**Implementation approach**:
```typescript
// Pseudo-code for theme clustering
async function clusterPrdFleet(
  prds: Document[],
  nThemes = 10
): Promise<Map<string, Document[]>> {
  // 1. Generate embeddings for each PRD
  const embeddings: number[][] = [];
  for (const prd of prds) {
    const text = `${prd.title}\n${prd.sections.problem}\n${prd.sections.solution}`;
    const embedding = await llm.embed(text);  // OpenAI embeddings API
    embeddings.push(embedding);
  }

  // 2. Cluster using K-means (use ml-kmeans or similar)
  const clusters = kmeans(embeddings, nThemes);

  // 3. Generate theme labels using LLM
  const themes = new Map<string, Document[]>();
  for (const [clusterId, prdIndices] of clusters.entries()) {
    const clusterPrds = prdIndices.map(i => prds[i]);
    const label = await llm.generate(
      `What 2-3 word theme unifies these initiatives?\n` +
      `${clusterPrds.map(p => p.title).join(', ')}`
    );
    themes.set(label, clusterPrds);
  }

  return themes;
}
```

**Trade-offs**:
| Approach | Pros | Cons |
|----------|------|------|
| **GPT embeddings** | Best semantic understanding | API cost, latency |
| **SBERT/MiniLM** | Local, fast, robust | Less nuanced |
| **Manual tagging** | Human judgment | Doesn't scale, inconsistent |

**Recommendation**: Start with local embeddings (MiniLM) for cost; upgrade to GPT for nuanced cases.

#### 12.2.2 Duplicate & Overlap Detection

**Why**: Large portfolios accumulate 10-20% redundant initiatives (different names, same goal).

**Detection pipeline**:
```yaml
# Semantic similarity detection
pipeline:
  - tokenize: Remove stopwords, stem terms
  - embed: Generate semantic embedding
  - compare: Pairwise cosine similarity
  - threshold: Flag pairs > 0.85 similarity
  - human_review: Confirm duplicates vs. legitimate variants
```

**Output format**:
```
┌────────────────────────────────────────────────────────────────┐
│ POTENTIAL DUPLICATES                                            │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│ 🔴 HIGH (>0.92 similarity) — Likely true duplicates            │
│    PRD-047: "Mobile Checkout Redesign"                          │
│    PRD-089: "Checkout Flow Mobile Optimization"                 │
│    Similarity: 0.94 | Recommended: MERGE                        │
│                                                                 │
│ 🟡 MEDIUM (0.85-0.92) — Review for overlap                     │
│    PRD-023: "Customer Dashboard Analytics"                      │
│    PRD-056: "Usage Metrics Dashboard"                           │
│    Similarity: 0.87 | Recommended: REVIEW                       │
│                                                                 │
│ Potential savings: 12 PRDs (8% of portfolio)                    │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

#### 12.2.3 Dependency Mapping

**Why**: Hidden dependencies are the "silent killer" of roadmaps. PRD-A assumes PRD-B ships first, but nobody documented it.

**AI-assisted dependency detection**:
```typescript
interface Dependency {
  from: string;  // PRD ID
  to: string;    // PRD ID it depends on
  type: 'explicit' | 'implicit';
  reason: string;
}

async function detectDependencies(prds: Document[]): Promise<Dependency[]> {
  const dependencies: Dependency[] = [];

  for (const prd of prds) {
    // Extract explicit dependencies (mentioned in doc)
    const explicit = extractMentions(prd.sections.technical);

    // Detect implicit dependencies via LLM
    const implicit = await llm.analyze(
      `What other initiatives must be complete before this can ship?\n` +
      `Title: ${prd.title}\n` +
      `Solution: ${prd.sections.solution}\n` +
      `Technical constraints: ${prd.sections.constraints}\n` +
      `Other initiatives in portfolio: ${prds.map(p => p.title).join(', ')}`
    );

    dependencies.push(...explicit, ...implicit);
  }

  return dependencies;
}
```

**Dependency graph output**:
```
                    ┌─────────────────────┐
                    │  API Platform v2    │
                    │  (Platform Team)    │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
     ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
     │  Mobile     │  │  Partner    │  │  Analytics  │
     │  Checkout   │  │  Portal     │  │  Dashboard  │
     └──────┬──────┘  └──────┬──────┘  └─────────────┘
            │                │
            └────────┬───────┘
                     ▼
            ┌─────────────────┐
            │  Launch Event   │
            │  (Marketing)    │
            └─────────────────┘

⚠️ Critical Path: API Platform → Mobile Checkout → Launch Event
⚠️ Bottleneck: Platform Team (3 dependents)
```

#### 12.2.4 AI-Enhanced Priority Scoring

**RICE with AI-predicted values**:

| Factor | Traditional | AI-Enhanced |
|--------|-------------|-------------|
| **Reach** | PM estimates | Predict from usage data + segment analysis |
| **Impact** | PM judgment | NLP analysis of support tickets + reviews |
| **Confidence** | PM gut feel | Statistical confidence from historical accuracy |
| **Effort** | Eng estimate | Predict from similar past initiatives + code analysis |

**Example output**:
```
┌────────────────────────────────────────────────────────────────────────────┐
│ RICE SCORING: Mobile Checkout Redesign                                      │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Factor       Score    Source                   AI Confidence               │
│  ───────────  ───────  ─────────────────────    ─────────────               │
│  Reach        12,000   Predicted from segment   ██████████░░ 85%           │
│                        analysis (mobile users                               │
│                        completing purchases)                                │
│                                                                             │
│  Impact       2.5      Support tickets mention  ████████░░░░ 72%           │
│               (High)   checkout 340x/month;                                 │
│                        NPS comments cite pain                               │
│                                                                             │
│  Confidence   80%      Similar initiatives hit  ███████████░ 90%           │
│                        targets 4/5 times                                    │
│                                                                             │
│  Effort       3 mo     Comparable scope to      ██████░░░░░░ 55%           │
│                        2023 cart redesign;                                  │
│                        ⚠️ New team, lower conf                              │
│                                                                             │
│  ───────────────────────────────────────────────────────────────────────── │
│  RICE Score: (12,000 × 2.5 × 0.8) / 3 = 8,000                              │
│  Portfolio Rank: #7 of 94                                                   │
│                                                                             │
└────────────────────────────────────────────────────────────────────────────┘
```

### 12.3 Prioritization Frameworks at Scale

#### 12.3.1 Framework Selection Guide

| Framework | Best For | Scales To | Effort |
|-----------|----------|-----------|--------|
| **ICE** (Impact × Confidence × Ease) | Quick triage, early-stage | 30-50 items | Low |
| **RICE** (Reach × Impact × Confidence / Effort) | Feature prioritization | 50-100 items | Medium |
| **WSJF** (Cost of Delay / Job Size) | SAFe environments, sequencing | 100+ items | High |
| **Opportunity Scoring** | Customer-facing features | 20-50 items | High (requires survey) |
| **OKR Alignment** | Strategy-heavy portfolios | Any size | Medium |

#### 12.3.2 WSJF for Large Portfolios (Recommended)

**Formula**: `Priority = Cost of Delay / Job Size`

**Cost of Delay components**:
```
Cost of Delay = User Value + Time Criticality + Risk Reduction
                ─────────   ───────────────   ──────────────
                (1-10)           (1-10)           (1-10)
```

**Scoring guidance**:
| Factor | 1-3 | 4-6 | 7-10 |
|--------|-----|-----|------|
| **User Value** | Nice to have | Important improvement | Critical need |
| **Time Criticality** | Can wait 6+ months | Window in 3-6 months | Deadline <3 months |
| **Risk Reduction** | Minimal risk addressed | Moderate risk addressed | Major risk mitigated |

**Why WSJF scales**:
- Relative scoring (1-10) is faster than absolute estimation
- Forces trade-off conversations (what's MORE valuable?)
- Natural sequencing output (highest first)
- Compatible with SAFe/Agile portfolio management

#### 12.3.3 Tiered Prioritization System

For 50-100+ PRDs, apply different rigor at different tiers:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         TIERED PRIORITIZATION                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  100 PRDs                                                                    │
│      │                                                                       │
│      ▼                                                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  TIER 1: Quick Filter (ICE, 5 min/PRD)                                │   │
│  │  Goal: Eliminate bottom 50%                                           │   │
│  │  Output: 50 PRDs                                                      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│      │                                                                       │
│      ▼                                                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  TIER 2: Strategic Filter (OKR Alignment)                             │   │
│  │  Goal: Keep only strategy-aligned                                     │   │
│  │  Output: 30 PRDs                                                      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│      │                                                                       │
│      ▼                                                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  TIER 3: Deep Scoring (WSJF/RICE, 30 min/PRD)                         │   │
│  │  Goal: Rank order the top candidates                                  │   │
│  │  Output: Ranked backlog                                               │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│      │                                                                       │
│      ▼                                                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  TIER 4: Portfolio Balance Check                                      │   │
│  │  Goal: Ensure mix of bets (horizon, risk, theme)                      │   │
│  │  Output: Final roadmap                                                │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 12.4 Portfolio Health Dashboard

**Key metrics to track**:

```
┌────────────────────────────────────────────────────────────────────────────┐
│ PORTFOLIO HEALTH                                              Q1 2025      │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  VOLUME                          QUALITY                                   │
│  ───────                         ───────                                   │
│  Total PRDs:         94          Avg Readiness Score:    67/100           │
│  Active (in dev):    23          PRDs with blockers:     8                │
│  Approved (queued):  31          Stale (>90 days):       12               │
│  Draft:              40          Missing success metrics: 18              │
│                                                                            │
│  STRATEGIC ALIGNMENT             BALANCE                                   │
│  ───────────────────             ───────                                   │
│  OKR 1 (Growth):     34 PRDs     ┌─────────────────────────────────────┐  │
│  OKR 2 (Retention):  28 PRDs     │ Risk Distribution                    │  │
│  OKR 3 (Platform):   19 PRDs     │ ████████░░░░░░░░░░░░ Low (42%)      │  │
│  Unaligned:          13 PRDs ⚠️  │ ██████████████░░░░░░ Med (58%)      │  │
│                                   │ ░░░░░░░░░░░░░░░░░░░░ High (0%) ⚠️  │  │
│  THEMES                          └─────────────────────────────────────┘  │
│  ────────                                                                  │
│  1. Checkout Experience    18     HORIZON                                  │
│  2. Mobile Platform        15     ───────                                  │
│  3. Analytics & Insights   14     H1 (Now):      45%                      │
│  4. Partner Integration    12     H2 (Next):     41%                      │
│  5. Security & Compliance  11     H3 (Future):   14% ⚠️ too few bets     │
│  6. Developer Experience   10                                              │
│  7. Other                  14                                              │
│                                                                            │
│  ⚠️ ALERTS                                                                 │
│  • 13 PRDs not aligned to any OKR — review for pruning                    │
│  • 0 high-risk bets — portfolio may be too conservative                   │
│  • 12 stale PRDs — consider archiving or reviving                         │
│  • Platform team is bottleneck for 8 initiatives                          │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### 12.5 Best Practices from Top PM Organizations

#### Google: North Star + HEART

- **North Star Metric** drives portfolio-level decisions
- **HEART Framework** (Happiness, Engagement, Adoption, Retention, Task Success) for UX initiatives
- **20% time** allows bottom-up innovation outside portfolio process

#### Amazon: Working Backwards + Two-Pizza Teams

- **PR/FAQ** for major initiatives forces customer outcome clarity before prioritization
- **Two-pizza teams** own slices of portfolio with autonomy
- **Tenets** (ordered principles) break prioritization ties

#### Spotify: Squads + Bets Framework

- **Squads** own missions, not projects (long-term focus)
- **Bets** framework: categorize initiatives by confidence level
- **Post-mortem**: "Autonomy requires alignment" — portfolio priorities set by leadership

#### Key Anti-patterns to Avoid

1. **Scoring theater**: Running WSJF workshops without changing behavior
2. **Recency bias**: Newest PRDs get attention; old ones rot
3. **HiPPO effect**: Highest Paid Person's Opinion overrides scores
4. **100% consensus**: Frameworks surface disagreements, don't eliminate them
5. **Static portfolios**: Quarterly prioritization → continuous process

### 12.6 Tool Landscape

| Tool | Portfolio Strength | AI Features | Integration | Price |
|------|-------------------|-------------|-------------|-------|
| **Dragonboat** | Dependency mapping, strategy-to-execution | Real-time analytics | Jira, roadmap tools | Enterprise |
| **Productboard** | Customer feedback → prioritization | Spark (planning), Pulse (VoC), Intent summaries | Jira, Slack | $19+/mo + AI add-on |
| **Airfocus** | Modular frameworks, Priority Poker | AI Assist scoring, PRD generation | Jira, Trello | $69/editor/mo |
| **Aha!** | Comprehensive roadmapping | AI assistant | 30+ integrations | $59-149/user/mo |
| **Planview** | Enterprise dependency visualization | Limited native | 60+ connectors | Enterprise |

**Build vs. Buy recommendation**:
- **Buy** portfolio visualization + dependency tracking (hard to build well)
- **Build** LLM clustering + scoring (avoid vendor lock-in on AI, customize to your data)

### 12.7 Implementation in AI PRD Generator

#### Phase 2A: Fleet Analytics (Read-Only)
```bash
aiprd fleet status                    # Portfolio health dashboard
aiprd fleet themes                    # Auto-clustered themes
aiprd fleet duplicates                # Potential duplicate detection
aiprd fleet dependencies              # Dependency graph
aiprd fleet stale                     # PRDs needing attention
```

#### Phase 2B: Fleet Operations (Actions)
```bash
aiprd fleet score --framework wsjf    # Batch scoring
aiprd fleet rank                      # Generate ranked backlog
aiprd fleet prune                     # Archive stale PRDs
aiprd fleet merge <prd1> <prd2>       # Merge duplicates
aiprd fleet align --okrs okrs.yaml    # Score against OKRs
```

#### Phase 2C: Fleet AI
```bash
aiprd fleet ask "Which PRDs address mobile checkout?"
aiprd fleet ask "What's blocking the platform team?"
aiprd fleet ask "Which initiatives have no owner?"
```

#### Data Model Extensions

```typescript
// packages/shared/src/types/portfolio.ts

export interface Portfolio {
  id: string;
  name: string;
  documents: string[];  // PRD IDs

  // Clustering
  themes: Record<string, string[]>;  // themeName -> PRD IDs
  themeEmbeddings?: ArrayBuffer;  // cached embeddings

  // Prioritization
  scoringFramework: 'rice' | 'wsjf' | 'ice';
  scores: Record<string, number>;  // PRD ID -> score
  rankedBacklog: string[];  // ordered PRD IDs

  // Strategic alignment
  okrs: OKR[];
  alignmentScores: Record<string, Record<string, number>>;  // PRD ID -> OKR ID -> score

  // Health
  lastAnalyzed: string;
  healthMetrics: PortfolioHealth;
}

export interface PortfolioHealth {
  totalPrds: number;
  activePrds: number;
  stalePrds: string[];
  avgReadiness: number;
  unalignedPrds: string[];
  bottleneckTeams: string[];
  riskDistribution: Record<'low' | 'med' | 'high', number>;
  horizonDistribution: Record<'h1' | 'h2' | 'h3', number>;
}

export interface PortfolioDependency {
  fromPrd: string;
  toPrd: string;
  type: 'blocks' | 'informs' | 'shared_resource';
  confidence: number;  // AI confidence in detected dependency
  source: 'explicit' | 'ai_detected';
}
```

---

## Appendix: Research Sources

### Primary Competitor
- [ChatPRD](https://www.chatprd.ai/)
- [ChatPRD Review](https://www.banani.co/blog/chatprd-ai-review)
- [5 AI PRD Tools Compared](https://firesidepm.substack.com/p/i-tested-5-ai-tools-to-write-a-prdheres)

### PRD Best Practices
- [Product School PRD Template](https://productschool.com/blog/product-strategy/product-template-requirements-document-prd)
- [Atlassian PRD Guide](https://www.atlassian.com/agile/product-management/requirements)
- [15 PRD Templates Guide](https://www.prodmgmt.world/blog/prd-template-guide)

### Collaboration Patterns
- [Notion Comments Guide](https://www.notion.com/help/guides/how-teams-can-use-comments-for-better-collaboration)
- [Confluence Document Review](https://www.appfox.io/blog/improve-document-review-process-confluence-pages/)
- [Async Collaboration Guide](https://lucid.co/blog/asynchronous-collaboration-guide)

### Role Perspectives
- [PM/Eng/Design Collaboration](https://www.tryspringstudio.com/news/the-relationship-between-product-design-and-engineering)
- [Design Handoff Guide](https://www.figma.com/blog/the-designers-handbook-for-developer-handoff/)
- [Product Management Processes](https://growth.eladgil.com/book/chapter-7-product-management/product-management-processes/)

### Document Types
- [One-Pager Guide](https://blog.logrocket.com/product-management/what-is-a-one-pager-examples-rules-template/)
- [PRD vs Spec](https://www.productplan.com/glossary/product-requirements-document/)
- [Phase-Gate Process](https://en.wikipedia.org/wiki/Phase-gate_process)

### Portfolio Management Tools
- [Planview Product Portfolio Management](https://www.planview.com/products-solutions/solutions/product-innovation-portfolio-management/product-portfolio-management/)
- [Aha! Product Portfolio Roadmaps](https://www.aha.io/roadmapping/guide/product-roadmap/what-is-a-product-portfolio-roadmap)
- [Airfocus Productboard Alternatives](https://airfocus.com/blog/productboard-alternatives/)
- [Dragonboat Dependency Management](https://dragonboat.io/blog/manage-product-roadmap-dependencies/)

### AI/ML for Portfolio Management
- [AI in Backlog Management](https://thedigitalprojectmanager.com/productivity/ai-in-backlog-management/)
- [Text Clustering with LLM Embeddings](https://arxiv.org/html/2403.15112v4)
- [Semantic Duplicate Detection](https://www.qualicen.de/semantic-smells/)
- [AI-Powered Prioritization Models](https://agileseekers.com/blog/best-5-ai-powered-prioritization-models-for-product-roadmaps)

### Prioritization Frameworks
- [How Product Experts Prioritize](https://airfocus.com/blog/how-product-experts-prioritize-prioritization-techniques-used-by-google-amazon-microsoft/)
- [Spotify Model](https://productschool.com/blog/product-fundamentals/spotify-model-scaling-agile)
- [SAFe Lean Portfolio Management](https://framework.scaledagile.com/lean-portfolio-management)
- [RICE Prioritization](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/)
- [Opportunity Scoring](https://airfocus.com/glossary/what-is-opportunity-scoring/)
- [Kano Model](https://productschool.com/blog/product-fundamentals/kano-model)
- [OKR Alignment](https://airfocus.com/blog/aligning-okrs-strategy-business-objectives/)
