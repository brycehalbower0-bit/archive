import type { DifficultyConfig } from "../game.interface";

/**
 * Utility class for managing game configuration.
 * Handles merging difficulty configs with custom settings and providing type-safe access.
 */
export class ConfigManager {
  /**
   * Merge difficulty configuration with custom settings.
   * Custom settings take precedence over difficulty config params.
   * @param difficultyConfig - Base difficulty configuration
   * @param customSettings - Optional custom settings to override
   * @returns Merged configuration
   */
  static mergeConfig(
    difficultyConfig: DifficultyConfig,
    customSettings?: Record<string, unknown>
  ): DifficultyConfig {
    if (!customSettings || Object.keys(customSettings).length === 0) {
      return difficultyConfig;
    }

    // Merge params, with customSettings taking precedence
    const mergedParams = {
      ...difficultyConfig.params,
      ...customSettings,
    };

    return {
      ...difficultyConfig,
      params: mergedParams,
    };
  }

  /**
   * Get a parameter value from config with type safety.
   * @param config - Configuration object
   * @param key - Parameter key
   * @param defaultValue - Default value if not found
   * @returns Parameter value or default
   */
  static getParam<T>(config: DifficultyConfig, key: string, defaultValue?: T): T | undefined {
    const value = config.params[key];
    if (value === undefined || value === null) {
      return defaultValue;
    }
    return value as T;
  }

  /**
   * Get a number parameter with validation.
   * @param config - Configuration object
   * @param key - Parameter key
   * @param defaultValue - Default value if not found
   * @returns Number value or default
   */
  static getNumberParam(config: DifficultyConfig, key: string, defaultValue?: number): number | undefined {
    const value = this.getParam<unknown>(config, key, defaultValue);
    if (value === undefined || value === null) {
      return defaultValue;
    }
    if (typeof value === 'number') {
      return value;
    }
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? defaultValue : parsed;
    }
    return defaultValue;
  }

  /**
   * Get a boolean parameter with validation.
   * @param config - Configuration object
   * @param key - Parameter key
   * @param defaultValue - Default value if not found
   * @returns Boolean value or default
   */
  static getBooleanParam(config: DifficultyConfig, key: string, defaultValue?: boolean): boolean {
    const value = this.getParam<unknown>(config, key, defaultValue);
    if (value === undefined || value === null) {
      return defaultValue ?? false;
    }
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true' || value === '1';
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    return defaultValue ?? false;
  }

  /**
   * Get a string parameter.
   * @param config - Configuration object
   * @param key - Parameter key
   * @param defaultValue - Default value if not found
   * @returns String value or default
   */
  static getStringParam(config: DifficultyConfig, key: string, defaultValue?: string): string | undefined {
    const value = this.getParam<unknown>(config, key, defaultValue);
    if (value === undefined || value === null) {
      return defaultValue;
    }
    if (typeof value === 'string') {
      return value;
    }
    return String(value);
  }
}
