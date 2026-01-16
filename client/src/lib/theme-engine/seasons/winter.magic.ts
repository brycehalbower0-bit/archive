/**
 * Winter Season - Frosted Silence (Magic/Fantasy Mode)
 * Ice-blue tint, drifting snow + frost vignette
 */
import { ThemeTokens, type ThemeTokensConfig } from '../ThemeTokens';

export const winterMagicTokens: ThemeTokensConfig = {
  palette: {
    primary: '200 90% 85%',    // Ice blue
    secondary: '0 0% 98%',      // Pearl white
    accent: '190 70% 70%',      // Pale cyan
    muted: '220 15% 75%',       // Silver-gray
    highlight: '0 0% 100%',     // Bright white highlights
    background: '210 30% 96%',  // Cool background
  },
  blur: '24px',
  opacity: '0.9',
  tint: '200 50% 85%',
  borderGlow: 'rgba(200, 220, 255, 0.25)',
  highlightIntensity: '0.5',
  shadowIntensity: '0.3',
  animationSpeed: '1.2',
  density: '1.0',
  causticsOpacity: '0.25',
  bloomRadius: '50px',
};

export function createWinterMagicTokens(): ThemeTokens {
  return new ThemeTokens(winterMagicTokens);
}