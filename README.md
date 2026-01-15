# AI PRD Generator

A TypeScript CLI tool for AI-powered PRD (Product Requirements Document) generation. It helps product managers create high-quality PRDs through guided interviews and AI assistance.

## Features

- **Guided Interview Process** - AI-guided interviews to capture requirements systematically
- **Multiple Document Templates** - One-pager, Standard PRD, Technical Spec
- **AI-Powered Review** - Gap analysis, clarity scoring, CPO-level feedback
- **Collaboration Tools** - Comments, approvals, workflow management
- **Export Options** - Export to Markdown format

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd aiprd

# Install dependencies
pnpm install

# Build the project
pnpm build

# Link globally (optional)
pnpm link --global
```

## Configuration

Set your Anthropic API key:

```bash
export ANTHROPIC_API_KEY=your-api-key
```

Or configure via the CLI:

```bash
aiprd config set anthropic.apiKey your-api-key
```

## Usage

### Create a New Document

```bash
# Start interactive PRD creation
aiprd new

# Use a specific template
aiprd new --template one-pager
aiprd new --template standard-prd
aiprd new --template technical-spec
```

### List Documents

```bash
# List all documents
aiprd list

# Filter by status
aiprd list --status draft
aiprd list --status approved
```

### Review Documents

```bash
# Quick review
aiprd review <doc-id>

# Deep review with detailed analysis
aiprd review <doc-id> --mode deep

# Check document readiness
aiprd status <doc-id>
```

### Collaboration

```bash
# Add a comment
aiprd comment <doc-id> "This needs more detail"
aiprd comment <doc-id> "Blocker issue" --type blocker

# List comments
aiprd comments <doc-id>
aiprd comments <doc-id> --blockers

# Resolve a comment
aiprd resolve <comment-id>

# Request review
aiprd request-review <doc-id> --reviewers "alice,bob"

# Approve a document
aiprd approve <doc-id> --role engineering_lead

# Advance workflow status
aiprd advance <doc-id>
```

### Export

```bash
# Export to markdown (prints to stdout)
aiprd export <doc-id>

# Export to a file
aiprd export <doc-id> --output ./my-prd.md

# Export without metadata
aiprd export <doc-id> --no-metadata
```

### Edit

```bash
# Open document in your editor
aiprd edit <doc-id>

# Edit a specific section
aiprd edit <doc-id> --section problem
```

### Templates

```bash
# List available templates
aiprd templates

# Show template details
aiprd templates show standard-prd
```

### Configuration

```bash
# Show current configuration
aiprd config

# Set a configuration value
aiprd config set anthropic.model claude-sonnet-4-20250514
aiprd config set storage.path ~/.aiprd/data
```

## Fleet Management (Portfolio-Scale Analytics)

Manage and analyze your entire portfolio of PRDs.

### Portfolio Health Dashboard

```bash
# Show portfolio health metrics
aiprd fleet status

# Filter by portfolio
aiprd fleet status --portfolio my-portfolio
```

### Theme Detection

```bash
# Auto-cluster PRDs into themes
aiprd fleet themes

# Limit number of themes
aiprd fleet themes --num-themes 5
```

### Duplicate Detection

```bash
# Find potential duplicate PRDs
aiprd fleet duplicates
```

### Dependency Analysis

```bash
# Show dependency graph between PRDs
aiprd fleet dependencies
```

### Stale PRD Detection

```bash
# Find PRDs not updated in 90+ days
aiprd fleet stale

# Archive stale PRDs
aiprd fleet prune --dry-run  # Preview first
aiprd fleet prune --yes      # Execute
```

### Prioritization

```bash
# Score PRDs using different frameworks
aiprd fleet score --framework ice   # Impact × Confidence × Ease
aiprd fleet score --framework rice  # Reach × Impact × Confidence / Effort
aiprd fleet score --framework wsjf  # Cost of Delay / Job Size

# Use AI to predict scoring factors
aiprd fleet score --framework wsjf --ai

# Generate ranked backlog
aiprd fleet rank --top 10
```

### OKR Alignment

```bash
# Score PRDs against company OKRs
aiprd fleet align --okrs '[{"id":"o1","objective":"Grow revenue 20%","keyResults":["Increase ARPU"]}]'
```

### Merge Duplicates

```bash
# Merge two duplicate PRDs
aiprd fleet merge <prd1-id> <prd2-id>
aiprd fleet merge <prd1-id> <prd2-id> --keep 2  # Keep second PRD
```

### Natural Language Queries

```bash
# Ask questions about your portfolio
aiprd fleet ask "How many PRDs are in draft status?"
aiprd fleet ask "Which PRDs mention authentication?"
aiprd fleet ask "Compare the checkout and payment PRDs"
aiprd fleet ask "Summarize the portfolio health"
```

### Portfolio Organization

```bash
# Create a portfolio
aiprd portfolio create "Mobile Team"

# Add PRDs to portfolio
aiprd portfolio add <portfolio-id> <doc-id>

# List portfolios
aiprd portfolio list
```

## Document Status Workflow

Documents progress through the following statuses:

1. **Draft** - Initial creation
2. **Problem Review** - Problem statement under review
3. **Solution Review** - Solution under review
4. **Approved** - Ready for development
5. **In Development** - Being built
6. **Launched** - Released to users
7. **Archived** - No longer active

Status transitions require:
- Completion of required sections
- Resolution of blocker comments
- Required approvals from stakeholders

## Templates

### One-Pager
Quick exploration document for validating ideas.

### Standard PRD
Full PRD with problem statement, solution, metrics, and more.

### Technical Spec
Detailed technical specification for engineering handoff.

## Development

```bash
# Type check
pnpm typecheck

# Lint
pnpm lint

# Run tests
pnpm test

# Build
pnpm build
```

## License

MIT
