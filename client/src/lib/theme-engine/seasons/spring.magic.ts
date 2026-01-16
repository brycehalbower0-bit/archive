/**
 * Spring Season - Petal Bloom (Magic/Fantasy Mode)
 * Blush + soft green tint, drifting flower petals + soft pollen specks
 */
import { ThemeTokens, type ThemeTokensConfig } from '../ThemeTokens';

export const springMagicTokens: ThemeTokensConfig = {
  palette: {
    primary: '140 40% 75%',    // Soft green
    secondary: '50 60% 90%',   // Blush pink
    accent: '320 50% 70%',     // Petal pink
    muted: '140 20% 65%',      // Sage green
    highlight: '50 60% 90%',   // Pearlescent border glow
    background: '140 30% 97%', // Spring background
  },
  blur: '22px',
  opacity: '0.9',
  tint: '140 40% 75%',
  borderGlow: 'rgba(180, 255, 220, 0.3)',
  highlightIntensity: '0.45',
  shadowIntensity: '0.35',
  animationSpeed: '1.1',
  density: '0.9',
  causticsOpacity: '0.35',
  bloomRadius: '45px',
};

export function createSpringMagicTokens(): ThemeTokens {
  return new ThemeTokens(springMagicTokens);
}