/**
 * Unit tests for ThemeTokens
 */
import { describe, it, expect, beforeEach, afterEach } from 'tsx/test/test';
import { ThemeTokens } from '../ThemeTokens';

describe('ThemeTokens', () => {
  let rootElement: HTMLElement;

  beforeEach(() => {
    rootElement = document.createElement('div');
    document.body.appendChild(rootElement);
  });

  afterEach(() => {
    if (rootElement.parentNode) {
      rootElement.parentNode.removeChild(rootElement);
    }
  });

  it('should create ThemeTokens instance', () => {
    const config = {
      palette: {
        primary: '30 90% 60%',
        secondary: '15 95% 55%',
        accent: '0 85% 50%',
        muted: '25 40% 40%',
        highlight: '45 85% 70%',
      },
      blur: '20px',
      opacity: '0.85',
      tint: '30 90% 60%',
      borderGlow: 'rgba(255, 200, 100, 0.3)',
      highlightIntensity: '0.4',
      shadowIntensity: '0.6',
      animationSpeed: '0.8',
    };

    const tokens = new ThemeTokens(config);
    expect(tokens).toBeInstanceOf(ThemeTokens);
  });

  it('should apply CSS variables to root element', () => {
    const config = {
      palette: {
        primary: '30 90% 60%',
        secondary: '15 95% 55%',
        accent: '0 85% 50%',
        muted: '25 40% 40%',
        highlight: '45 85% 70%',
      },
      blur: '20px',
      opacity: '0.85',
      tint: '30 90% 60%',
      borderGlow: 'rgba(255, 200, 100, 0.3)',
      highlightIntensity: '0.4',
      shadowIntensity: '0.6',
      animationSpeed: '0.8',
    };

    const tokens = new ThemeTokens(config);
    tokens.applyToRoot(rootElement);

    // Check that CSS variables are set
    expect(rootElement.style.getPropertyValue('--lg-blur')).toBe('20px');
    expect(rootElement.style.getPropertyValue('--lg-opacity')).toBe('0.85');
    expect(rootElement.style.getPropertyValue('--lg-tint')).toBe('30 90% 60%');
    expect(rootElement.style.getPropertyValue('--glass-primary')).toBe('30 90% 60%');
    expect(rootElement.style.getPropertyValue('--lg-primary')).toBe('30 90% 60%');
  });

  it('should apply optional properties when provided', () => {
    const config = {
      palette: {
        primary: '30 90% 60%',
        secondary: '15 95% 55%',
        accent: '0 85% 50%',
        muted: '25 40% 40%',
        highlight: '45 85% 70%',
        background: '25 35% 95%',
      },
      blur: '20px',
      opacity: '0.85',
      tint: '30 90% 60%',
      borderGlow: 'rgba(255, 200, 100, 0.3)',
      highlightIntensity: '0.4',
      shadowIntensity: '0.6',
      animationSpeed: '0.8',
      density: '1.1',
      causticsOpacity: '0.3',
      bloomRadius: '40px',
    };

    const tokens = new ThemeTokens(config);
    tokens.applyToRoot(rootElement);

    expect(rootElement.style.getPropertyValue('--lg-density')).toBe('1.1');
    expect(rootElement.style.getPropertyValue('--lg-caustics-opacity')).toBe('0.3');
    expect(rootElement.style.getPropertyValue('--lg-bloom-radius')).toBe('40px');
    expect(rootElement.style.getPropertyValue('--lg-background')).toBe('25 35% 95%');
  });

  it('should return read-only config copy', () => {
    const config = {
      palette: {
        primary: '30 90% 60%',
        secondary: '15 95% 55%',
        accent: '0 85% 50%',
        muted: '25 40% 40%',
        highlight: '45 85% 70%',
      },
      blur: '20px',
      opacity: '0.85',
      tint: '30 90% 60%',
      borderGlow: 'rgba(255, 200, 100, 0.3)',
      highlightIntensity: '0.4',
      shadowIntensity: '0.6',
      animationSpeed: '0.8',
    };

    const tokens = new ThemeTokens(config);
    const configCopy = tokens.getConfig();

    expect(configCopy).toEqual(config);
    expect(configCopy).not.toBe(config); // Should be a copy, not reference
  });
});