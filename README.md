# AI PRD Generator

AI-powered Product Requirements Document generation tool. Transform rough ideas into structured, reviewable PRDs through guided interviews and AI assistance.

## Features

- **Guided Interviews** - Structured question flow prevents premature solutioning
- **Multiple Templates** - One-pager, Standard PRD, Technical Spec
- **AI Review** - CPO-level feedback with actionable suggestions
- **Collaboration** - Comments, approvals, status workflow
- **Readiness Scoring** - Know when your PRD is ready to share

## Installation

```bash
pnpm install
pnpm build
```

## Usage

```bash
# Create a new PRD
aiprd new

# Create with specific template
aiprd new --template one-pager

# Review an existing PRD
aiprd review <doc_id>

# List all documents
aiprd list

# Export to markdown
aiprd export <doc_id> --to markdown
```

## Configuration

Set your Anthropic API key:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
```

Or use the config command:

```bash
aiprd config set llm.apiKey sk-ant-...
```

## Commands

| Command | Description |
|---------|-------------|
| `aiprd new` | Create new document via guided interview |
| `aiprd list` | List all documents |
| `aiprd review <id>` | AI review with feedback |
| `aiprd status <id>` | Show readiness score |
| `aiprd comment <id> "text"` | Add comment |
| `aiprd approve <id>` | Add approval |
| `aiprd export <id>` | Export document |
| `aiprd templates` | List available templates |
| `aiprd config` | Manage configuration |

## Development

```bash
# Run in watch mode
pnpm dev

# Run tests
pnpm test

# Run linter
pnpm lint

# Type check
pnpm typecheck
```

## License

MIT
