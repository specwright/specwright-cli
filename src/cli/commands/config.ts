import chalk from 'chalk';
import type { Command } from 'commander';
import {
  type ConfigKey,
  getConfigPath,
  getConfigValue,
  getConfigWithEnv,
  isConfigured,
  loadConfig,
  saveConfig,
  setConfigValue,
} from '../../utils/config.js';

const VALID_KEYS: ConfigKey[] = [
  'anthropic.apiKey',
  'anthropic.model',
  'anthropic.maxTokens',
  'storage.path',
];

export function registerConfigCommand(program: Command): void {
  const configCmd = program.command('config').description('View and manage configuration');

  configCmd
    .command('show', { isDefault: true })
    .description('Show current configuration')
    .action(async () => {
      try {
        const config = getConfigWithEnv(await loadConfig());
        const configPath = getConfigPath();

        console.log(chalk.bold('\nConfiguration'));
        console.log(chalk.dim(`File: ${configPath}\n`));

        console.log(chalk.cyan('Anthropic:'));
        console.log(`  API Key: ${maskApiKey(config.anthropic.apiKey)}`);
        console.log(`  Model: ${config.anthropic.model}`);
        console.log(`  Max Tokens: ${config.anthropic.maxTokens}`);
        console.log();

        console.log(chalk.cyan('Storage:'));
        console.log(`  Path: ${config.storage.path}`);
        console.log();

        if (isConfigured(config)) {
          console.log(chalk.green('✓ Configuration is complete'));
        } else {
          console.log(chalk.yellow('⚠ API key not configured'));
          console.log(chalk.dim('  Set with: aiprd config set anthropic.apiKey <your-key>'));
          console.log(chalk.dim('  Or set ANTHROPIC_API_KEY environment variable'));
        }
      } catch (error) {
        console.error(
          chalk.red(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
        );
        process.exit(1);
      }
    });

  configCmd
    .command('set <key> <value>')
    .description('Set a configuration value')
    .action(async (key: string, value: string) => {
      if (!isValidKey(key)) {
        console.error(chalk.red(`Invalid key: ${key}`));
        console.log(chalk.dim('\nValid keys:'));
        for (const k of VALID_KEYS) {
          console.log(chalk.dim(`  - ${k}`));
        }
        process.exit(1);
      }

      try {
        const config = await loadConfig();
        const updated = setConfigValue(config, key as ConfigKey, value);
        await saveConfig(updated);

        console.log(
          chalk.green(`✓ Set ${key} = ${key.includes('apiKey') ? maskApiKey(value) : value}`)
        );
      } catch (error) {
        console.error(
          chalk.red(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
        );
        process.exit(1);
      }
    });

  configCmd
    .command('get <key>')
    .description('Get a configuration value')
    .action(async (key: string) => {
      if (!isValidKey(key)) {
        console.error(chalk.red(`Invalid key: ${key}`));
        process.exit(1);
      }

      try {
        const config = getConfigWithEnv(await loadConfig());
        const value = getConfigValue(config, key as ConfigKey);

        if (value === undefined) {
          console.log(chalk.dim('(not set)'));
        } else if (key.includes('apiKey')) {
          console.log(maskApiKey(String(value)));
        } else {
          console.log(value);
        }
      } catch (error) {
        console.error(
          chalk.red(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
        );
        process.exit(1);
      }
    });

  configCmd
    .command('path')
    .description('Show the configuration file path')
    .action(() => {
      console.log(getConfigPath());
    });
}

function isValidKey(key: string): boolean {
  return VALID_KEYS.includes(key as ConfigKey);
}

function maskApiKey(key: string | undefined): string {
  if (!key) return chalk.dim('(not set)');
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}${'*'.repeat(key.length - 8)}${key.slice(-4)}`;
}
