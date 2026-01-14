import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type AppConfig,
  getConfigValue,
  getConfigWithEnv,
  isConfigured,
  loadConfig,
  saveConfig,
  setConfigValue,
} from '../../src/utils/config.js';

describe('Config', () => {
  let testDir: string;
  let configPath: string;

  beforeEach(async () => {
    testDir = join(tmpdir(), `aiprd-config-test-${Date.now()}`);
    await mkdir(testDir, { recursive: true });
    configPath = join(testDir, 'config.json');

    vi.stubEnv('AIPRD_CONFIG_PATH', configPath);
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    vi.stubEnv('AIPRD_STORAGE_PATH', '');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(testDir, { recursive: true, force: true });
  });

  describe('loadConfig', () => {
    it('should return default config when file does not exist', async () => {
      const config = await loadConfig(configPath);

      expect(config.anthropic.model).toBe('claude-sonnet-4-20250514');
      expect(config.anthropic.maxTokens).toBe(4096);
    });

    it('should load config from file', async () => {
      const testConfig = {
        anthropic: {
          apiKey: 'test-key',
          model: 'custom-model',
          maxTokens: 2048,
        },
        storage: {
          path: '/custom/path',
        },
      };

      await writeFile(configPath, JSON.stringify(testConfig));

      const config = await loadConfig(configPath);

      expect(config.anthropic.apiKey).toBe('test-key');
      expect(config.anthropic.model).toBe('custom-model');
      expect(config.anthropic.maxTokens).toBe(2048);
      expect(config.storage.path).toBe('/custom/path');
    });

    it('should apply defaults for missing fields', async () => {
      const partialConfig = {
        anthropic: {
          apiKey: 'test-key',
        },
      };

      await writeFile(configPath, JSON.stringify(partialConfig));

      const config = await loadConfig(configPath);

      expect(config.anthropic.apiKey).toBe('test-key');
      expect(config.anthropic.model).toBe('claude-sonnet-4-20250514');
      expect(config.anthropic.maxTokens).toBe(4096);
    });
  });

  describe('saveConfig', () => {
    it('should save config to file', async () => {
      const config: AppConfig = {
        anthropic: {
          apiKey: 'new-key',
          model: 'new-model',
          maxTokens: 8192,
        },
        storage: {
          path: '/new/path',
        },
      };

      await saveConfig(config, configPath);

      const loaded = await loadConfig(configPath);
      expect(loaded.anthropic.apiKey).toBe('new-key');
      expect(loaded.anthropic.model).toBe('new-model');
    });

    it('should create parent directories', async () => {
      const nestedPath = join(testDir, 'nested', 'deep', 'config.json');

      const config: AppConfig = {
        anthropic: { model: 'test', maxTokens: 100 },
        storage: { path: '/test' },
      };

      await saveConfig(config, nestedPath);

      const loaded = await loadConfig(nestedPath);
      expect(loaded.anthropic.model).toBe('test');
    });
  });

  describe('getConfigWithEnv', () => {
    it('should override with environment variables', () => {
      vi.stubEnv('ANTHROPIC_API_KEY', 'env-api-key');
      vi.stubEnv('AIPRD_STORAGE_PATH', '/env/storage/path');

      const config: AppConfig = {
        anthropic: { model: 'file-model', maxTokens: 4096 },
        storage: { path: '/file/path' },
      };

      const result = getConfigWithEnv(config);

      expect(result.anthropic.apiKey).toBe('env-api-key');
      expect(result.storage.path).toBe('/env/storage/path');
      expect(result.anthropic.model).toBe('file-model');
    });

    it('should prefer file config over env when both exist', () => {
      vi.stubEnv('ANTHROPIC_API_KEY', 'env-key');

      const config: AppConfig = {
        anthropic: { apiKey: 'file-key', model: 'model', maxTokens: 4096 },
        storage: { path: '/path' },
      };

      const result = getConfigWithEnv(config);

      expect(result.anthropic.apiKey).toBe('file-key');
    });
  });

  describe('isConfigured', () => {
    it('should return true when API key is set', () => {
      const config: AppConfig = {
        anthropic: { apiKey: 'key', model: 'model', maxTokens: 4096 },
        storage: { path: '/path' },
      };

      expect(isConfigured(config)).toBe(true);
    });

    it('should return false when API key is not set', () => {
      const config: AppConfig = {
        anthropic: { model: 'model', maxTokens: 4096 },
        storage: { path: '/path' },
      };

      expect(isConfigured(config)).toBe(false);
    });
  });

  describe('getConfigValue / setConfigValue', () => {
    it('should get config values', () => {
      const config: AppConfig = {
        anthropic: { apiKey: 'key', model: 'model', maxTokens: 4096 },
        storage: { path: '/path' },
      };

      expect(getConfigValue(config, 'anthropic.apiKey')).toBe('key');
      expect(getConfigValue(config, 'anthropic.model')).toBe('model');
      expect(getConfigValue(config, 'anthropic.maxTokens')).toBe(4096);
      expect(getConfigValue(config, 'storage.path')).toBe('/path');
    });

    it('should set config values', () => {
      const config: AppConfig = {
        anthropic: { model: 'old-model', maxTokens: 4096 },
        storage: { path: '/old/path' },
      };

      let updated = setConfigValue(config, 'anthropic.apiKey', 'new-key');
      expect(updated.anthropic.apiKey).toBe('new-key');

      updated = setConfigValue(config, 'anthropic.model', 'new-model');
      expect(updated.anthropic.model).toBe('new-model');

      updated = setConfigValue(config, 'anthropic.maxTokens', '8192');
      expect(updated.anthropic.maxTokens).toBe(8192);

      updated = setConfigValue(config, 'storage.path', '/new/path');
      expect(updated.storage.path).toBe('/new/path');
    });
  });
});
