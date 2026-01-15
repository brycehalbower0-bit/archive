/**
 * Utility class for extracting settings from metadata and customSettings with fallback logic.
 * Provides type-safe methods for common setting extraction patterns.
 */
export class SettingsExtractor {
  /**
   * Get a setting value with fallback priority: customSettings > metadata > defaultValue
   * @param key - Setting key name
   * @param metadata - Optional metadata object (from puzzle)
   * @param customSettings - Optional custom settings object
   * @param defaultValue - Default value if not found
   * @returns The setting value or default
   */
  static getSetting<T>(
    key: string,
    metadata?: Record<string, unknown>,
    customSettings?: Record<string, unknown>,
    defaultValue?: T
  ): T | undefined {
    // Priority: customSettings > metadata > defaultValue
    if (customSettings && key in customSettings) {
      return customSettings[key] as T;
    }
    if (metadata && key in metadata) {
      return metadata[key] as T;
    }
    return defaultValue;
  }

  /**
   * Get a number setting with type coercion and validation.
   * @param key - Setting key name
   * @param metadata - Optional metadata object
   * @param customSettings - Optional custom settings object
   * @param defaultValue - Default value if not found
   * @returns The number value or default
   */
  static getNumberSetting(
    key: string,
    metadata?: Record<string, unknown>,
    customSettings?: Record<string, unknown>,
    defaultValue?: number
  ): number | undefined {
    const value = this.getSetting<unknown>(key, metadata, customSettings, defaultValue);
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
   * Get a boolean setting with type coercion.
   * @param key - Setting key name
   * @param metadata - Optional metadata object
   * @param customSettings - Optional custom settings object
   * @param defaultValue - Default value if not found
   * @returns The boolean value or default
   */
  static getBooleanSetting(
    key: string,
    metadata?: Record<string, unknown>,
    customSettings?: Record<string, unknown>,
    defaultValue?: boolean
  ): boolean {
    const value = this.getSetting<unknown>(key, metadata, customSettings, defaultValue);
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
   * Get a string setting.
   * @param key - Setting key name
   * @param metadata - Optional metadata object
   * @param customSettings - Optional custom settings object
   * @param defaultValue - Default value if not found
   * @returns The string value or default
   */
  static getStringSetting(
    key: string,
    metadata?: Record<string, unknown>,
    customSettings?: Record<string, unknown>,
    defaultValue?: string
  ): string | undefined {
    const value = this.getSetting<unknown>(key, metadata, customSettings, defaultValue);
    if (value === undefined || value === null) {
      return defaultValue;
    }
    if (typeof value === 'string') {
      return value;
    }
    return String(value);
  }
}
