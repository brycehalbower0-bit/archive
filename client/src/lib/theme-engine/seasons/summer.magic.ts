/**
 * Summer Season - Solar Wave (Magic/Fantasy Mode)
 * Aqua + sun-gold accents, floating light motes + subtle heat shimmer illusion
 */
import { ThemeTokens, type ThemeTokensConfig } from '../ThemeTokens';

export const summerMagicTokens: ThemeTokensConfig = {
  palette: {
    primary: '180 70% 70%',    // Aqua
    secondary: '45 90% 85%',   // Sun gold
    accent: '200 80% 75%',     // Sky blue
    muted: '180 30% 60%',      // Teal-gray
    highlight: '45 90% 85%',   // Sun-gold highlights
    background: '180 40% 95%', // Summer background
  },
  blur: '20px',
  opacity: '0.88',
  tint: '180 70% 70%',
  borderGlow: 'rgba(100, 255, 255, 0.4)',
  highlightIntensity: '0.5',
  shadowIntensity: '0.4',
  animationSpeed: '1.3',
  density: '0.95',
  causticsOpacity: '0.5',
  bloomRadius: '60px',
};

export function createSummerMagicTokens(): ThemeTokens {
  return new ThemeTokens(summerMagicTokens);
}