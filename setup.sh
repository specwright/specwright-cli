#!/bin/bash
# setup.sh - Initialize the project for Ralph loop

set -e

echo "🚀 Setting up AI PRD Generator project..."

# Initialize git if not already
if [ ! -d ".git" ]; then
    echo "📦 Initializing git repository..."
    git init
fi

# Install dependencies
echo "📥 Installing dependencies..."
pnpm install

# Create directory structure
echo "📁 Creating directory structure..."
mkdir -p src/cli/commands
mkdir -p src/core/interview
mkdir -p src/core/generator
mkdir -p src/core/analysis
mkdir -p src/core/collaboration
mkdir -p src/core/llm/prompts
mkdir -p src/models
mkdir -p src/storage
mkdir -p src/exporters
mkdir -p src/utils
mkdir -p templates
mkdir -p tests/models
mkdir -p tests/core
mkdir -p tests/storage
mkdir -p tests/fixtures

# Create placeholder files so git tracks directories
touch src/cli/commands/.gitkeep
touch src/core/interview/.gitkeep
touch src/core/generator/.gitkeep
touch src/core/analysis/.gitkeep
touch src/core/collaboration/.gitkeep
touch src/core/llm/prompts/.gitkeep
touch src/models/.gitkeep
touch src/storage/.gitkeep
touch src/exporters/.gitkeep
touch src/utils/.gitkeep
touch templates/.gitkeep
touch tests/models/.gitkeep
touch tests/core/.gitkeep
touch tests/storage/.gitkeep
touch tests/fixtures/.gitkeep

# Initial commit
echo "💾 Creating initial commit..."
git add -A
git commit -m "chore: initial project setup"

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo ""
echo "OPTION A - Automated (recommended):"
echo "  1. Exit the sandbox: exit"
echo "  2. Run from Mac terminal: ./ralph-runner-host.sh"
echo "  (This handles rate limits automatically)"
echo ""
echo "OPTION B - Manual:"
echo "  1. Install plugin: /plugin install ralph-loop@claude-plugins-official"
echo "  2. Start Ralph: /ralph-loop \"Read PROMPT.md and SPEC.md...\" --max-iterations 300"
echo "  (You'll need to manually restart after rate limits)"
echo ""
