// Fleet Analytics CLI Commands
// Provides portfolio-scale PRD analytics and management

import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { FleetEngine } from '../../core/fleet/index.js';
import type { LLMAdapter } from '../../core/llm/adapter.js';
import { ClaudeAdapter } from '../../core/llm/claude.js';
import { MockEmbeddingAdapter } from '../../core/llm/voyage-embedding.js';
import {
  predictScoringFactors,
  scoreDocument,
  scoreOKRAlignment,
} from '../../core/scoring/index.js';
import type { OKR, PortfolioHealth, PriorityScore, ScoringFramework } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import type { Storage } from '../../storage/interface.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerFleetCommands(program: Command): void {
  const fleet = program
    .command('fleet')
    .description('Portfolio-scale fleet analytics and management');

  // Analytics commands
  registerStatusCommand(fleet);
  registerThemesCommand(fleet);
  registerDuplicatesCommand(fleet);
  registerDependenciesCommand(fleet);
  registerStaleCommand(fleet);

  // Operations commands
  registerScoreCommand(fleet);
  registerRankCommand(fleet);
  registerPruneCommand(fleet);
  registerMergeCommand(fleet);
  registerAlignCommand(fleet);

  // AI commands
  registerAskCommand(fleet);
}

export function registerPortfolioCommands(program: Command): void {
  const portfolio = program.command('portfolio').description('Portfolio management commands');

  registerPortfolioCreateCommand(portfolio);
  registerPortfolioAddCommand(portfolio);
  registerPortfolioListCommand(portfolio);
}

// Helper to create FleetEngine
async function createFleetEngine(): Promise<FleetEngine> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const llm = new ClaudeAdapter({
    provider: 'anthropic',
    apiKey: config.anthropic.apiKey ?? process.env.ANTHROPIC_API_KEY ?? '',
    model: config.anthropic.model ?? 'claude-sonnet-4-20250514',
    maxTokens: config.anthropic.maxTokens ?? 4096,
  });

  // Use mock embedding adapter for now (production would use VoyageEmbeddingAdapter)
  const embeddingAdapter = new MockEmbeddingAdapter(1024);

  return new FleetEngine({
    storage,
    llm,
    embeddingAdapter,
  });
}

// Fleet status command
function registerStatusCommand(fleet: Command): void {
  fleet
    .command('status')
    .description(
      `Show portfolio health dashboard with key metrics

Displays:
  - Total PRD counts by status (draft, approved, active)
  - Average readiness score with color coding
  - Stale PRDs that haven't been updated in 90+ days
  - PRDs with blockers and missing metrics
  - Risk and horizon distribution across portfolio`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .action(async (options: { portfolio?: string }) => {
      try {
        await runStatusCommand(options.portfolio);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runStatusCommand(portfolioId?: string): Promise<void> {
  const spinner = ora('Analyzing portfolio health...').start();

  const engine = await createFleetEngine();
  const health = await engine.getPortfolioHealth(portfolioId);

  spinner.stop();

  printHealthDashboard(health, portfolioId);
}

function printHealthDashboard(health: PortfolioHealth, portfolioId?: string): void {
  const title = portfolioId ? `Portfolio Health: ${portfolioId}` : 'Portfolio Health';
  console.log(chalk.bold.cyan(`\n${title}\n`));

  // Overview section
  console.log(chalk.bold('Overview'));
  console.log(`  Total PRDs:     ${chalk.white(health.totalPrds)}`);
  console.log(`  Active:         ${chalk.blue(health.activePrds)}`);
  console.log(`  Approved:       ${chalk.green(health.approvedPrds)}`);
  console.log(`  Draft:          ${chalk.gray(health.draftPrds)}`);
  console.log();

  // Health indicators
  console.log(chalk.bold('Health Indicators'));

  // Readiness score with color coding
  const readinessColor =
    health.avgReadiness >= 80 ? chalk.green : health.avgReadiness >= 60 ? chalk.yellow : chalk.red;
  console.log(`  Avg Readiness:  ${readinessColor(`${health.avgReadiness}%`)}`);

  // Stale PRDs
  if (health.stalePrds.length > 0) {
    console.log(
      `  Stale PRDs:     ${chalk.yellow(health.stalePrds.length)} ${chalk.dim('(90+ days)')}`
    );
  } else {
    console.log(`  Stale PRDs:     ${chalk.green('0')}`);
  }

  // Blockers
  if (health.prdsWithBlockers > 0) {
    console.log(`  With Blockers:  ${chalk.red(health.prdsWithBlockers)}`);
  } else {
    console.log(`  With Blockers:  ${chalk.green('0')}`);
  }

  // Missing metrics
  if (health.missingMetrics > 0) {
    console.log(`  Missing Metrics: ${chalk.yellow(health.missingMetrics)}`);
  } else {
    console.log(`  Missing Metrics: ${chalk.green('0')}`);
  }

  console.log();

  // Risk distribution
  console.log(chalk.bold('Risk Distribution'));
  const totalRisk =
    health.riskDistribution.low + health.riskDistribution.medium + health.riskDistribution.high;
  if (totalRisk > 0) {
    console.log(`  Low:    ${chalk.green(health.riskDistribution.low)}`);
    console.log(`  Medium: ${chalk.yellow(health.riskDistribution.medium)}`);
    console.log(`  High:   ${chalk.red(health.riskDistribution.high)}`);
  } else {
    console.log(chalk.dim('  No risk data available'));
  }

  console.log();

  // Horizon distribution
  console.log(chalk.bold('Horizon Distribution'));
  const totalHorizon =
    health.horizonDistribution.h1 + health.horizonDistribution.h2 + health.horizonDistribution.h3;
  if (totalHorizon > 0) {
    console.log(`  H1 (Now):   ${chalk.cyan(health.horizonDistribution.h1)}`);
    console.log(`  H2 (Next):  ${chalk.blue(health.horizonDistribution.h2)}`);
    console.log(`  H3 (Later): ${chalk.magenta(health.horizonDistribution.h3)}`);
  } else {
    console.log(chalk.dim('  No horizon data available'));
  }

  console.log();
  console.log(chalk.dim(`Last analyzed: ${new Date(health.lastAnalyzed).toLocaleString()}`));
}

// Fleet themes command
function registerThemesCommand(fleet: Command): void {
  fleet
    .command('themes')
    .description(
      `Auto-cluster PRDs into semantic themes using AI

Uses embedding vectors to group similar PRDs together, then generates
descriptive theme names using AI. Helps identify focus areas and related
work across your portfolio.`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('-n, --num-themes <number>', 'Number of themes to generate', '10')
    .action(async (options: { portfolio?: string; numThemes?: string }) => {
      try {
        await runThemesCommand(options.portfolio, Number.parseInt(options.numThemes ?? '10', 10));
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runThemesCommand(portfolioId?: string, numThemes = 10): Promise<void> {
  const spinner = ora('Clustering PRDs into themes...').start();

  const engine = await createFleetEngine();
  const themes = await engine.getThemes(portfolioId, numThemes);

  spinner.stop();

  if (themes.length === 0) {
    console.log(chalk.yellow('\nNo documents to cluster.'));
    return;
  }

  console.log(chalk.bold.cyan(`\nThemes (${themes.length})\n`));

  for (const theme of themes) {
    console.log(chalk.bold(`\u{1F3F7}  ${theme.name}`));
    console.log(chalk.dim(`   ${theme.documents.length} PRD(s):`));
    for (const doc of theme.documents) {
      console.log(`     \u2022 ${doc.title} ${chalk.dim(`(${doc.id.slice(0, 8)})`)}`);
    }
    console.log();
  }
}

// Fleet duplicates command
function registerDuplicatesCommand(fleet: Command): void {
  fleet
    .command('duplicates')
    .description(
      `Detect potential duplicate PRDs using semantic similarity

Compares PRD content using embedding vectors to find documents that may
cover the same topic. Provides recommendations:
  - merge: High similarity (>95%), likely duplicates
  - review: Moderate similarity (85-95%), manual review suggested
  - ignore: Lower similarity, probably distinct`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('-t, --threshold <number>', 'Similarity threshold (0-1)', '0.85')
    .action(async (options: { portfolio?: string; threshold?: string }) => {
      try {
        await runDuplicatesCommand(options.portfolio);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runDuplicatesCommand(portfolioId?: string): Promise<void> {
  const spinner = ora('Detecting duplicate PRDs...').start();

  const engine = await createFleetEngine();
  const duplicates = await engine.detectDuplicates(portfolioId);

  spinner.stop();

  if (duplicates.length === 0) {
    console.log(chalk.green('\n\u2705 No duplicate PRDs found.'));
    return;
  }

  console.log(chalk.bold.cyan(`\nPotential Duplicates (${duplicates.length})\n`));

  for (const dup of duplicates) {
    const similarityPct = Math.round(dup.similarity * 100);
    const recommendationIcon = getRecommendationIcon(dup.recommendation);
    const recommendationColor = getRecommendationColor(dup.recommendation);

    console.log(`${recommendationIcon} ${chalk.bold(dup.prd1Title)}`);
    console.log(`   ${chalk.dim('vs')} ${chalk.bold(dup.prd2Title)}`);
    console.log(`   Similarity: ${chalk.yellow(`${similarityPct}%`)}`);
    console.log(`   Recommendation: ${recommendationColor(dup.recommendation)}`);
    console.log();
  }
}

function getRecommendationIcon(recommendation: 'merge' | 'review' | 'ignore'): string {
  switch (recommendation) {
    case 'merge':
      return chalk.red('\u26A0');
    case 'review':
      return chalk.yellow('\u{1F50D}');
    case 'ignore':
      return chalk.gray('\u2022');
  }
}

function getRecommendationColor(
  recommendation: 'merge' | 'review' | 'ignore'
): (s: string) => string {
  switch (recommendation) {
    case 'merge':
      return chalk.red;
    case 'review':
      return chalk.yellow;
    case 'ignore':
      return chalk.gray;
  }
}

// Fleet dependencies command
function registerDependenciesCommand(fleet: Command): void {
  fleet
    .command('dependencies')
    .description(
      `Show dependency graph between PRDs

Detects both explicit dependencies (mentioned in text) and AI-detected
implicit dependencies. Groups results by type:
  - Blocking: PRD A must complete before PRD B can start
  - Informational: PRD A informs/relates to PRD B
  - Shared Resource: Both PRDs use same team/API/resource`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .action(async (options: { portfolio?: string }) => {
      try {
        await runDependenciesCommand(options.portfolio);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runDependenciesCommand(portfolioId?: string): Promise<void> {
  const spinner = ora('Detecting dependencies...').start();

  const engine = await createFleetEngine();
  const dependencies = await engine.detectDependencies(portfolioId);

  spinner.stop();

  if (dependencies.length === 0) {
    console.log(chalk.green('\n\u2705 No dependencies detected.'));
    return;
  }

  console.log(chalk.bold.cyan(`\nDependencies (${dependencies.length})\n`));

  // Group by type
  const byType = {
    blocks: dependencies.filter((d) => d.type === 'blocks'),
    informs: dependencies.filter((d) => d.type === 'informs'),
    shared_resource: dependencies.filter((d) => d.type === 'shared_resource'),
  };

  if (byType.blocks.length > 0) {
    console.log(chalk.bold.red('Blocking Dependencies:'));
    for (const dep of byType.blocks) {
      printDependency(dep);
    }
    console.log();
  }

  if (byType.informs.length > 0) {
    console.log(chalk.bold.yellow('Informational Dependencies:'));
    for (const dep of byType.informs) {
      printDependency(dep);
    }
    console.log();
  }

  if (byType.shared_resource.length > 0) {
    console.log(chalk.bold.blue('Shared Resources:'));
    for (const dep of byType.shared_resource) {
      printDependency(dep);
    }
    console.log();
  }
}

function printDependency(dep: {
  fromPrd: { id: string; title: string };
  toPrd: { id: string; title: string };
  confidence: number;
  source: 'explicit' | 'ai_detected';
  reason?: string;
}): void {
  const sourceIcon = dep.source === 'explicit' ? '\u{1F517}' : '\u{1F916}';
  console.log(`  ${sourceIcon} ${dep.fromPrd.title} \u2192 ${dep.toPrd.title}`);
  console.log(`     ${chalk.dim('Confidence:')} ${dep.confidence}%`);
  if (dep.reason) {
    console.log(`     ${chalk.dim('Reason:')} ${dep.reason}`);
  }
}

// Fleet stale command
function registerStaleCommand(fleet: Command): void {
  fleet
    .command('stale')
    .description(
      `Show PRDs that haven't been updated recently

Lists PRDs that may need attention based on last update date. Color codes
by severity:
  - Red: 180+ days stale (critical)
  - Yellow: 120-180 days stale (warning)
  - Gray: 90-120 days stale (notice)

Use 'fleet prune' to archive stale PRDs.`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('-d, --days <number>', 'Days threshold for stale', '90')
    .action(async (options: { portfolio?: string; days?: string }) => {
      try {
        await runStaleCommand(options.portfolio);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runStaleCommand(portfolioId?: string): Promise<void> {
  const spinner = ora('Finding stale PRDs...').start();

  const engine = await createFleetEngine();
  const stalePrds = await engine.findStalePrds(portfolioId);

  spinner.stop();

  if (stalePrds.length === 0) {
    console.log(chalk.green('\n\u2705 No stale PRDs found.'));
    return;
  }

  console.log(chalk.bold.cyan(`\nStale PRDs (${stalePrds.length})\n`));

  for (const { document, daysSinceUpdate } of stalePrds) {
    const severity =
      daysSinceUpdate > 180 ? chalk.red : daysSinceUpdate > 120 ? chalk.yellow : chalk.gray;
    console.log(`\u23F0 ${chalk.bold(document.title)}`);
    console.log(`   ${chalk.dim('ID:')} ${document.id.slice(0, 8)}`);
    console.log(`   ${chalk.dim('Status:')} ${document.status.replace(/_/g, ' ')}`);
    console.log(`   ${chalk.dim('Days since update:')} ${severity(String(daysSinceUpdate))}`);
    console.log();
  }

  console.log(chalk.dim('Run `aiprd fleet prune` to archive stale PRDs.'));
}

// Helper to get storage and LLM
async function getStorageAndLLM(): Promise<{ storage: Storage; llm: LLMAdapter }> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const llm = new ClaudeAdapter({
    provider: 'anthropic',
    apiKey: config.anthropic.apiKey ?? process.env.ANTHROPIC_API_KEY ?? '',
    model: config.anthropic.model ?? 'claude-sonnet-4-20250514',
    maxTokens: config.anthropic.maxTokens ?? 4096,
  });

  return { storage, llm };
}

// Fleet score command
function registerScoreCommand(fleet: Command): void {
  fleet
    .command('score')
    .description(
      `Score PRDs using prioritization frameworks

Frameworks:
  ice  - Impact × Confidence × Ease (quick assessment)
  rice - Reach × Impact × Confidence / Effort (product teams)
  wsjf - Cost of Delay / Job Size (SAFe methodology)

Use --ai to have AI predict scoring factors from PRD content.`
    )
    .requiredOption('-f, --framework <type>', 'Scoring framework (ice, rice, wsjf)')
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('--ai', 'Use AI to predict scoring factors', false)
    .action(async (options: { framework: string; portfolio?: string; ai?: boolean }) => {
      try {
        await runScoreCommand(options.framework as ScoringFramework, options.portfolio, options.ai);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runScoreCommand(
  framework: ScoringFramework,
  portfolioId?: string,
  useAI = false
): Promise<void> {
  if (!['ice', 'rice', 'wsjf'].includes(framework)) {
    console.error(chalk.red(`Invalid framework: ${framework}. Use ice, rice, or wsjf.`));
    process.exit(1);
  }

  const spinner = ora(`Scoring PRDs with ${framework.toUpperCase()}...`).start();

  const { llm } = await getStorageAndLLM();
  const engine = await createFleetEngine();
  const documents = await engine.getDocuments(portfolioId);

  if (documents.length === 0) {
    spinner.stop();
    console.log(chalk.yellow('\nNo documents to score.'));
    return;
  }

  const scores: PriorityScore[] = [];

  for (const doc of documents) {
    let input = { document: doc };

    if (useAI) {
      const factors = await predictScoringFactors(doc, llm);
      input = { ...input, ...factors };
    }

    const score = scoreDocument(input, framework);
    scores.push(score);
  }

  spinner.stop();

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);

  console.log(chalk.bold.cyan(`\n${framework.toUpperCase()} Scores\n`));

  for (let i = 0; i < scores.length; i++) {
    const score = scores[i];
    if (!score) continue;
    const doc = documents.find((d) => d.id === score.documentId);
    const rank = i + 1;
    const rankIcon = rank <= 3 ? ['\u{1F947}', '\u{1F948}', '\u{1F949}'][rank - 1] : `${rank}.`;

    console.log(`${rankIcon} ${chalk.bold(doc?.title ?? score.documentId)}`);
    console.log(`   Score: ${chalk.yellow(score.score.toFixed(2))}`);
    printScoreDetails(score, framework);
    console.log();
  }
}

function printScoreDetails(score: PriorityScore, framework: ScoringFramework): void {
  switch (framework) {
    case 'ice':
      console.log(
        `   ${chalk.dim('I:')} ${score.impact} ${chalk.dim('C:')} ${score.confidence}% ${chalk.dim('E:')} ${score.ease}`
      );
      break;
    case 'rice':
      console.log(
        `   ${chalk.dim('R:')} ${score.reach} ${chalk.dim('I:')} ${score.impact} ${chalk.dim('C:')} ${score.confidence}% ${chalk.dim('E:')} ${score.effort}w`
      );
      break;
    case 'wsjf':
      console.log(
        `   ${chalk.dim('UV:')} ${score.userValue} ${chalk.dim('TC:')} ${score.timeCriticality} ${chalk.dim('RR:')} ${score.riskReduction} ${chalk.dim('JS:')} ${score.jobSize}`
      );
      break;
  }
}

// Fleet rank command
function registerRankCommand(fleet: Command): void {
  fleet
    .command('rank')
    .description(
      `Generate AI-powered ranked backlog

Uses AI to analyze PRD content and predict scoring factors, then ranks
all PRDs using the specified framework. Great for sprint planning or
prioritization reviews.`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('-f, --framework <type>', 'Scoring framework', 'wsjf')
    .option('-n, --top <number>', 'Show top N items', '20')
    .action(async (options: { portfolio?: string; framework?: string; top?: string }) => {
      try {
        await runRankCommand(
          options.portfolio,
          (options.framework as ScoringFramework) ?? 'wsjf',
          Number.parseInt(options.top ?? '20', 10)
        );
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runRankCommand(
  portfolioId?: string,
  framework: ScoringFramework = 'wsjf',
  topN = 20
): Promise<void> {
  const spinner = ora('Generating ranked backlog...').start();

  const { llm } = await getStorageAndLLM();
  const engine = await createFleetEngine();
  const documents = await engine.getDocuments(portfolioId);

  if (documents.length === 0) {
    spinner.stop();
    console.log(chalk.yellow('\nNo documents to rank.'));
    return;
  }

  // Score all documents with AI-predicted factors
  const scores: PriorityScore[] = [];
  for (const doc of documents) {
    const factors = await predictScoringFactors(doc, llm);
    const score = scoreDocument({ ...factors, document: doc }, framework);
    scores.push(score);
  }

  spinner.stop();

  // Sort by score and take top N
  scores.sort((a, b) => b.score - a.score);
  const rankedScores = scores.slice(0, topN);

  console.log(chalk.bold.cyan(`\nRanked Backlog (Top ${Math.min(topN, rankedScores.length)})\n`));
  console.log(chalk.dim(`Using ${framework.toUpperCase()} with AI-predicted factors\n`));

  for (let i = 0; i < rankedScores.length; i++) {
    const score = rankedScores[i];
    if (!score) continue;
    const doc = documents.find((d) => d.id === score.documentId);
    const rank = i + 1;

    console.log(`${chalk.bold.white(`#${rank}`)} ${chalk.bold(doc?.title ?? score.documentId)}`);
    console.log(`   ${chalk.dim('Score:')} ${chalk.yellow(score.score.toFixed(2))}`);
    console.log(`   ${chalk.dim('Status:')} ${doc?.status.replace(/_/g, ' ')}`);
  }
}

// Fleet prune command
function registerPruneCommand(fleet: Command): void {
  fleet
    .command('prune')
    .description(
      `Archive stale PRDs to clean up portfolio

Archives PRDs that haven't been updated in 90+ days. Use flags for safety:
  --dry-run  Preview what would be archived (recommended first)
  --yes      Skip confirmation prompt

Archived PRDs are not deleted, just moved to 'archived' status.`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('--dry-run', 'Show what would be archived without making changes', false)
    .option('-y, --yes', 'Skip confirmation', false)
    .action(async (options: { portfolio?: string; dryRun?: boolean; yes?: boolean }) => {
      try {
        await runPruneCommand(options.portfolio, options.dryRun, options.yes);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runPruneCommand(
  portfolioId?: string,
  dryRun = false,
  skipConfirmation = false
): Promise<void> {
  const spinner = ora('Finding stale PRDs to prune...').start();

  const { storage } = await getStorageAndLLM();
  const engine = await createFleetEngine();
  const stalePrds = await engine.findStalePrds(portfolioId);

  spinner.stop();

  if (stalePrds.length === 0) {
    console.log(chalk.green('\n\u2705 No stale PRDs to prune.'));
    return;
  }

  console.log(chalk.bold.cyan(`\nPRDs to Archive (${stalePrds.length})\n`));

  for (const { document, daysSinceUpdate } of stalePrds) {
    console.log(`\u{1F4E6} ${document.title} ${chalk.dim(`(${daysSinceUpdate} days stale)`)}`);
  }

  if (dryRun) {
    console.log(chalk.yellow('\n--dry-run: No changes made.'));
    return;
  }

  if (!skipConfirmation) {
    console.log(chalk.yellow(`\nThis will archive ${stalePrds.length} PRD(s).`));
    console.log(chalk.dim('Run with --yes to skip confirmation, or --dry-run to preview.'));
    return;
  }

  // Archive the PRDs
  const archiveSpinner = ora('Archiving stale PRDs...').start();
  let archived = 0;

  for (const { document } of stalePrds) {
    const result = await storage.updateDocument(document.id, {
      status: 'archived',
      updatedAt: new Date().toISOString(),
    });
    if (result.success) archived++;
  }

  archiveSpinner.stop();
  console.log(chalk.green(`\n\u2705 Archived ${archived} PRD(s).`));
}

// Fleet merge command
function registerMergeCommand(fleet: Command): void {
  fleet
    .command('merge <prd1> <prd2>')
    .description(
      `Merge two duplicate PRDs into one

Consolidates duplicate PRDs detected by 'fleet duplicates'. The kept
PRD gets a note about the merge, the other is archived.

Use --keep to specify which PRD to keep (1 or 2, defaults to 1).
Use --dry-run to preview the merge without making changes.`
    )
    .option('--keep <which>', 'Which PRD to keep (1 or 2)', '1')
    .option('--dry-run', 'Show what would be merged without making changes', false)
    .action(async (prd1: string, prd2: string, options: { keep?: string; dryRun?: boolean }) => {
      try {
        await runMergeCommand(prd1, prd2, options.keep === '2' ? 2 : 1, options.dryRun);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runMergeCommand(
  prd1Id: string,
  prd2Id: string,
  keepPrd: 1 | 2,
  dryRun = false
): Promise<void> {
  const spinner = ora('Analyzing PRDs for merge...').start();

  const { storage } = await getStorageAndLLM();

  const prd1Result = await storage.getDocument(prd1Id);
  const prd2Result = await storage.getDocument(prd2Id);

  if (!prd1Result.success) {
    spinner.stop();
    console.error(chalk.red(`\n\u274C PRD not found: ${prd1Id}`));
    return;
  }

  if (!prd2Result.success) {
    spinner.stop();
    console.error(chalk.red(`\n\u274C PRD not found: ${prd2Id}`));
    return;
  }

  spinner.stop();

  const prd1 = prd1Result.data;
  const prd2 = prd2Result.data;
  const keepDoc = keepPrd === 1 ? prd1 : prd2;
  const archiveDoc = keepPrd === 1 ? prd2 : prd1;

  console.log(chalk.bold.cyan('\nMerge Plan\n'));
  console.log(chalk.bold('Keep:'));
  console.log(
    `  ${chalk.green('\u2714')} ${keepDoc.title} ${chalk.dim(`(${keepDoc.id.slice(0, 8)})`)}`
  );
  console.log(`     Status: ${keepDoc.status.replace(/_/g, ' ')}`);
  console.log();
  console.log(chalk.bold('Archive:'));
  console.log(
    `  ${chalk.red('\u2716')} ${archiveDoc.title} ${chalk.dim(`(${archiveDoc.id.slice(0, 8)})`)}`
  );
  console.log(`     Status: ${archiveDoc.status.replace(/_/g, ' ')}`);
  console.log();

  if (dryRun) {
    console.log(chalk.yellow('--dry-run: No changes made.'));
    return;
  }

  const mergeSpinner = ora('Merging PRDs...').start();

  // Archive the document to be removed
  const archiveResult = await storage.updateDocument(archiveDoc.id, {
    status: 'archived',
    updatedAt: new Date().toISOString(),
  });

  // Add a note to the kept document about the merge
  const mergedSections = { ...keepDoc.sections };
  const mergeNote = `\n\n---\n_Merged from "${archiveDoc.title}" (${archiveDoc.id.slice(0, 8)}) on ${new Date().toLocaleDateString()}_`;

  if (mergedSections.notes) {
    mergedSections.notes += mergeNote;
  } else {
    mergedSections.notes = mergeNote.trim();
  }

  const updateResult = await storage.updateDocument(keepDoc.id, {
    sections: mergedSections,
    updatedAt: new Date().toISOString(),
  });

  mergeSpinner.stop();

  if (archiveResult.success && updateResult.success) {
    console.log(chalk.green('\n\u2705 PRDs merged successfully.'));
    console.log(`   ${chalk.dim('Kept:')} ${keepDoc.title}`);
    console.log(`   ${chalk.dim('Archived:')} ${archiveDoc.title}`);
  } else {
    console.error(chalk.red('\n\u274C Merge failed. Please check document status.'));
  }
}

// Fleet align command (OKR alignment)
function registerAlignCommand(fleet: Command): void {
  fleet
    .command('align')
    .description(
      `Score PRD alignment against company OKRs

Uses AI to analyze how well each PRD aligns with your OKRs. Shows
alignment percentage with visual bar and confidence score.

Example:
  aiprd fleet align --okrs '[{"id":"o1","objective":"Grow revenue 20%","keyResults":["Increase ARPU"]}]'`
    )
    .option('-p, --portfolio <id>', 'Filter by portfolio ID')
    .option('--okrs <json>', 'OKRs as JSON string')
    .action(async (options: { portfolio?: string; okrs?: string }) => {
      try {
        await runAlignCommand(options.portfolio, options.okrs);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runAlignCommand(portfolioId?: string, okrsJson?: string): Promise<void> {
  let okrs: OKR[] = [];

  if (okrsJson) {
    try {
      okrs = JSON.parse(okrsJson) as OKR[];
    } catch {
      console.error(chalk.red('Invalid OKRs JSON. Expected format:'));
      console.log(chalk.dim('[{"id": "okr-1", "objective": "...", "keyResults": ["..."]}]'));
      process.exit(1);
    }
  }

  if (okrs.length === 0) {
    console.log(chalk.yellow('\nNo OKRs provided. Use --okrs to specify OKRs as JSON.'));
    console.log(
      chalk.dim(
        'Example: --okrs \'[{"id":"o1","objective":"Increase revenue","keyResults":["Grow ARR 20%"]}]\''
      )
    );
    return;
  }

  const spinner = ora('Analyzing OKR alignment...').start();

  const { llm } = await getStorageAndLLM();
  const engine = await createFleetEngine();
  const documents = await engine.getDocuments(portfolioId);

  if (documents.length === 0) {
    spinner.stop();
    console.log(chalk.yellow('\nNo documents to analyze.'));
    return;
  }

  const scores: Array<{ doc: (typeof documents)[0]; score: PriorityScore }> = [];

  for (const doc of documents) {
    const score = await scoreOKRAlignment({ document: doc, okrs }, llm);
    scores.push({ doc, score });
  }

  spinner.stop();

  // Sort by alignment score descending
  scores.sort((a, b) => b.score.score - a.score.score);

  console.log(chalk.bold.cyan('\nOKR Alignment Scores\n'));

  for (const okr of okrs) {
    console.log(chalk.bold(`\u{1F3AF} ${okr.objective}`));
    console.log(chalk.dim(`   Key Results: ${okr.keyResults.join(', ')}`));
    console.log();
  }

  console.log(chalk.bold('PRD Alignment:\n'));

  for (const { doc, score } of scores) {
    const alignmentPct = Math.round(score.score);
    const color = alignmentPct >= 70 ? chalk.green : alignmentPct >= 40 ? chalk.yellow : chalk.red;
    const bar = '\u2588'.repeat(Math.floor(alignmentPct / 10));
    const emptyBar = '\u2591'.repeat(10 - Math.floor(alignmentPct / 10));

    console.log(`${color(bar)}${chalk.dim(emptyBar)} ${color(`${alignmentPct}%`)} ${doc.title}`);
    if (score.aiConfidence !== undefined) {
      console.log(`   ${chalk.dim(`AI Confidence: ${score.aiConfidence}%`)}`);
    }
  }
}

// Portfolio commands
function registerPortfolioCreateCommand(portfolio: Command): void {
  portfolio
    .command('create <name>')
    .description(
      `Create a new portfolio to organize PRDs

Portfolios group related PRDs together (e.g., by product area, team,
or initiative). Use portfolios to scope fleet commands to specific subsets.`
    )
    .option('-d, --description <text>', 'Portfolio description')
    .action(async (name: string, options: { description?: string }) => {
      try {
        await runPortfolioCreateCommand(name, options.description);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runPortfolioCreateCommand(name: string, description?: string): Promise<void> {
  const { storage } = await getStorageAndLLM();

  const now = new Date().toISOString();
  const id = `portfolio-${Date.now().toString(36)}`;

  const result = await storage.createPortfolio({
    id,
    name,
    description,
    documents: [],
    createdAt: now,
    updatedAt: now,
  });

  if (result.success) {
    console.log(chalk.green(`\n\u2705 Created portfolio: ${name}`));
    console.log(`   ${chalk.dim('ID:')} ${id}`);
  } else {
    console.error(chalk.red(`\n\u274C Failed to create portfolio: ${result.error}`));
  }
}

function registerPortfolioAddCommand(portfolio: Command): void {
  portfolio
    .command('add <portfolio-id> <doc-id>')
    .description(
      `Add a PRD to a portfolio

Associates an existing PRD with a portfolio. A PRD can belong to multiple
portfolios. Use 'aiprd list' to find document IDs.`
    )
    .action(async (portfolioId: string, docId: string) => {
      try {
        await runPortfolioAddCommand(portfolioId, docId);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runPortfolioAddCommand(portfolioId: string, docId: string): Promise<void> {
  const { storage } = await getStorageAndLLM();

  const portfolioResult = await storage.getPortfolio(portfolioId);
  if (!portfolioResult.success) {
    console.error(chalk.red(`\n\u274C Portfolio not found: ${portfolioId}`));
    return;
  }

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.error(chalk.red(`\n\u274C Document not found: ${docId}`));
    return;
  }

  const portfolio = portfolioResult.data;
  if (portfolio.documents.includes(docId)) {
    console.log(chalk.yellow('\nDocument already in portfolio.'));
    return;
  }

  const updateResult = await storage.updatePortfolio(portfolioId, {
    documents: [...portfolio.documents, docId],
    updatedAt: new Date().toISOString(),
  });

  if (updateResult.success) {
    console.log(chalk.green('\n\u2705 Added document to portfolio.'));
    console.log(`   ${chalk.dim('Portfolio:')} ${portfolio.name}`);
    console.log(`   ${chalk.dim('Document:')} ${docResult.data.title}`);
  } else {
    console.error(chalk.red(`\n\u274C Failed to update portfolio: ${updateResult.error}`));
  }
}

function registerPortfolioListCommand(portfolio: Command): void {
  portfolio
    .command('list')
    .description(
      `List all portfolios with document counts

Shows all portfolios you've created along with how many PRDs are
in each. Use portfolio IDs with fleet commands via --portfolio flag.`
    )
    .action(async () => {
      try {
        await runPortfolioListCommand();
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runPortfolioListCommand(): Promise<void> {
  const { storage } = await getStorageAndLLM();

  const result = await storage.listPortfolios();
  if (!result.success) {
    console.error(chalk.red(`\n\u274C Failed to list portfolios: ${result.error}`));
    return;
  }

  const portfolios = result.data;

  if (portfolios.length === 0) {
    console.log(chalk.yellow('\nNo portfolios found.'));
    console.log(chalk.dim('Create one with: aiprd portfolio create <name>'));
    return;
  }

  console.log(chalk.bold.cyan(`\nPortfolios (${portfolios.length})\n`));

  for (const p of portfolios) {
    console.log(chalk.bold(`\u{1F4C1} ${p.name}`));
    console.log(`   ${chalk.dim('ID:')} ${p.id}`);
    console.log(`   ${chalk.dim('Documents:')} ${p.documents.length}`);
    if (p.description) {
      console.log(`   ${chalk.dim('Description:')} ${p.description}`);
    }
    console.log();
  }
}

// Fleet AI Commands

function registerAskCommand(fleet: Command): void {
  fleet
    .command('ask <query>')
    .description(
      `Ask natural language questions about your PRD portfolio

Examples:
  aiprd fleet ask "How many PRDs are in draft status?"
  aiprd fleet ask "Which PRDs mention authentication?"
  aiprd fleet ask "Compare the checkout and payment PRDs"
  aiprd fleet ask "What are the common themes across all PRDs?"
  aiprd fleet ask "Summarize the portfolio health"
  aiprd fleet ask "Find PRDs with low readiness scores"`
    )
    .option('-p, --portfolio <id>', 'Scope to specific portfolio')
    .option('--no-stream', 'Disable streaming output', false)
    .action(async (query: string, options: { portfolio?: string; stream?: boolean }) => {
      try {
        await runAskCommand(query, options.portfolio, options.stream !== false);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

async function runAskCommand(query: string, portfolioId?: string, stream = true): Promise<void> {
  const spinner = ora('Analyzing portfolio and preparing response...').start();

  const { llm } = await getStorageAndLLM();
  const engine = await createFleetEngine();
  const documents = await engine.getDocuments(portfolioId);

  if (documents.length === 0) {
    spinner.stop();
    console.log(chalk.yellow('\nNo documents found to query.'));
    return;
  }

  // Build portfolio context for LLM
  const portfolioContext = buildPortfolioContext(documents);

  // Detect query type
  const queryType = detectQueryType(query);

  // Build the prompt
  const systemPrompt = buildFleetAISystemPrompt(queryType);
  const userPrompt = buildFleetAIUserPrompt(query, portfolioContext, queryType);

  spinner.stop();
  console.log();

  if (stream) {
    // Stream the response
    process.stdout.write(chalk.cyan('🤖 '));
    const result = await llm.complete(systemPrompt, userPrompt);
    if (result.success) {
      console.log(result.data.content);
    } else {
      console.error(chalk.red('Failed to generate response'));
    }
  } else {
    const result = await llm.complete(systemPrompt, userPrompt);
    if (result.success) {
      console.log(chalk.cyan('\n🤖 AI Response:\n'));
      console.log(result.data.content);
    } else {
      console.error(chalk.red('Failed to generate response'));
    }
  }

  console.log();
  console.log(
    chalk.dim(
      `Analyzed ${documents.length} PRD(s)${portfolioId ? ` in portfolio ${portfolioId}` : ''}`
    )
  );
}

type QueryType = 'search' | 'filter' | 'aggregate' | 'compare' | 'general';

function detectQueryType(query: string): QueryType {
  const lowerQuery = query.toLowerCase();

  // Search queries
  if (
    lowerQuery.includes('find') ||
    lowerQuery.includes('search') ||
    lowerQuery.includes('which') ||
    lowerQuery.includes('where')
  ) {
    return 'search';
  }

  // Filter queries
  if (
    lowerQuery.includes('filter') ||
    lowerQuery.includes('only') ||
    lowerQuery.includes('with status') ||
    lowerQuery.includes('by status')
  ) {
    return 'filter';
  }

  // Aggregate queries
  if (
    lowerQuery.includes('how many') ||
    lowerQuery.includes('count') ||
    lowerQuery.includes('total') ||
    lowerQuery.includes('average') ||
    lowerQuery.includes('summarize') ||
    lowerQuery.includes('overview')
  ) {
    return 'aggregate';
  }

  // Compare queries
  if (
    lowerQuery.includes('compare') ||
    lowerQuery.includes('difference') ||
    lowerQuery.includes('between') ||
    lowerQuery.includes('vs') ||
    lowerQuery.includes('versus')
  ) {
    return 'compare';
  }

  return 'general';
}

function buildPortfolioContext(
  documents: Array<{
    id: string;
    title: string;
    status: string;
    sections: Record<string, string>;
    readinessScore?: number | undefined;
    updatedAt: string;
  }>
): string {
  const summaries = documents.map((doc, i) => {
    const sections = Object.entries(doc.sections)
      .filter(([, v]) => v && v.length > 0)
      .map(([k, v]) => `    ${k}: ${v.slice(0, 200)}${v.length > 200 ? '...' : ''}`)
      .join('\n');

    return `${i + 1}. ${doc.title} (ID: ${doc.id.slice(0, 8)})
   Status: ${doc.status.replace(/_/g, ' ')}
   Readiness: ${doc.readinessScore ?? 'N/A'}%
   Last Updated: ${new Date(doc.updatedAt).toLocaleDateString()}
${sections}`;
  });

  return summaries.join('\n\n');
}

function buildFleetAISystemPrompt(queryType: QueryType): string {
  const basePrompt = `You are an AI assistant specialized in analyzing PRD (Product Requirements Document) portfolios.
You have been given a portfolio of PRDs and a question about them.
Provide helpful, concise, and actionable answers.

Guidelines:
- Be specific and reference PRD titles/IDs when relevant
- If the information isn't available, say so clearly
- Format responses for terminal readability (no markdown headers, use bullet points)
- Keep responses focused and under 500 words unless more detail is needed`;

  const typeSpecificGuidance: Record<QueryType, string> = {
    search: `
Focus on: Finding specific PRDs matching criteria
- List matching PRDs with their key attributes
- Explain why each result matches the query`,
    filter: `
Focus on: Filtering PRDs by attributes
- Group results by the filter criteria
- Include counts for each group`,
    aggregate: `
Focus on: Summarizing portfolio statistics
- Provide numerical summaries
- Identify trends or patterns
- Highlight outliers`,
    compare: `
Focus on: Comparing PRDs or attributes
- Create clear side-by-side comparisons
- Highlight key differences and similarities
- Provide recommendations if appropriate`,
    general: `
Focus on: Answering the question directly
- Use context from all available PRDs
- Provide relevant examples where helpful`,
  };

  return `${basePrompt}
${typeSpecificGuidance[queryType]}`;
}

function buildFleetAIUserPrompt(
  query: string,
  portfolioContext: string,
  _queryType: QueryType
): string {
  return `Here is the PRD portfolio:

${portfolioContext}

Question: ${query}

Please provide a helpful answer based on the PRD portfolio above.`;
}
