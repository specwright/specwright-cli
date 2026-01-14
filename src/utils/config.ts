import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { z } from 'zod';

export const AppConfigSchema = z.object({
  anthropic: z
    .object({
      apiKey: z.string().optional(),
      model: z.string().default('claude-sonnet-4-20250514'),
      maxTokens: z.number().default(4096),
    })
    .default({}),
  storage: z
    .object({
      path: z.string().default(join(homedir(), '.aiprd', 'data')),
    })
    .default({}),
  templates: z
    .object({
      path: z.string().default(join(homedir(), '.aiprd', 'templates')),
    })
    .default({}),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

const DEFAULT_CONFIG_PATH = join(homedir(), '.aiprd', 'config.json');

export async function loadConfig(configPath?: string): Promise<AppConfig> {
  const path = configPath ?? process.env.AIPRD_CONFIG_PATH ?? DEFAULT_CONFIG_PATH;

  try {
    const content = await readFile(path, 'utf-8');
    const parsed = JSON.parse(content);
    return AppConfigSchema.parse(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return getConfigWithEnv(AppConfigSchema.parse({}));
    }
    throw error;
  }
}

export async function saveConfig(config: AppConfig, configPath?: string): Promise<void> {
  const path = configPath ?? process.env.AIPRD_CONFIG_PATH ?? DEFAULT_CONFIG_PATH;

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(config, null, 2), 'utf-8');
}

export function getConfigWithEnv(config: AppConfig): AppConfig {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const storagePath = process.env.AIPRD_STORAGE_PATH;

  return {
    ...config,
    anthropic: {
      ...config.anthropic,
      apiKey: config.anthropic.apiKey ?? apiKey,
    },
    storage: {
      ...config.storage,
      path: storagePath ?? config.storage.path,
    },
  };
}

export function getConfigPath(): string {
  return process.env.AIPRD_CONFIG_PATH ?? DEFAULT_CONFIG_PATH;
}

export function isConfigured(config: AppConfig): boolean {
  return Boolean(config.anthropic.apiKey);
}

export type ConfigKey =
  | 'anthropic.apiKey'
  | 'anthropic.model'
  | 'anthropic.maxTokens'
  | 'storage.path';

export function getConfigValue(config: AppConfig, key: ConfigKey): string | number | undefined {
  const [section, prop] = key.split('.') as [keyof AppConfig, string];
  const sectionConfig = config[section] as Record<string, unknown>;
  return sectionConfig[prop] as string | number | undefined;
}

export function setConfigValue(config: AppConfig, key: ConfigKey, value: string): AppConfig {
  const [section, prop] = key.split('.') as [keyof AppConfig, string];

  if (section === 'anthropic') {
    if (prop === 'maxTokens') {
      return {
        ...config,
        anthropic: {
          ...config.anthropic,
          maxTokens: Number.parseInt(value, 10),
        },
      };
    }
    return {
      ...config,
      anthropic: {
        ...config.anthropic,
        [prop]: value,
      },
    };
  }

  if (section === 'storage') {
    return {
      ...config,
      storage: {
        ...config.storage,
        [prop]: value,
      },
    };
  }

  return config;
}
