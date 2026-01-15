// Fleet Analytics CLI Commands
// Provides portfolio-scale PRD analytics and management

import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { FleetEngine } from '../../core/fleet/index.js';
import { ClaudeAdapter } from '../../core/llm/claude.js';
import { MockEmbeddingAdapter } from '../../core/llm/voyage-embedding.js';
import type { PortfolioHealth } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerFleetCommands(program: Command): void {
  const fleet = program
    .command('fleet')
    .description('Portfolio-scale fleet analytics and management');

  registerStatusCommand(fleet);
  registerThemesCommand(fleet);
  registerDuplicatesCommand(fleet);
  registerDependenciesCommand(fleet);
  registerStaleCommand(fleet);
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
    .description('Show portfolio health dashboard')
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
    .description('Show auto-clustered themes')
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
    .description('Show potential duplicate PRDs')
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
    .description('Show dependency graph between PRDs')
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
    .description('Show PRDs needing attention (90+ days without update)')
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
