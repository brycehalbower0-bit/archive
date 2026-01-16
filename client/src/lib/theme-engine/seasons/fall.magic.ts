/**
 * Fall Season - Amber Drift (Magic/Fantasy Mode)
 * Warm amber/gold tint, drifting falling leaves
 */
import { ThemeTokens, type ThemeTokensConfig } from '../ThemeTokens';

export const fallMagicTokens: ThemeTokensConfig = {
  palette: {
    primary: '30 90% 60%',     // Amber gold
    secondary: '15 95% 55%',   // Deep orange
    accent: '0 85% 50%',       // Warm reds
    muted: '25 40% 40%',       // Smoky browns
    highlight: '45 85% 70%',   // Golden highlights
    background: '25 35% 95%',  // Warm background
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

export function createFallMagicTokens(): ThemeTokens {
  return new ThemeTokens(fallMagicTokens);
}