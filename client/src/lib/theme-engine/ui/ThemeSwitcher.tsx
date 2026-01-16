/**
 * ThemeSwitcher - Floating theme selector component
 * Provides dropdown for season selection with keyboard accessibility
 * Persists selection to localStorage and shows reduced motion indicator
 */
import * as React from 'react';
import { Palette, Sparkles } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { LiquidGlassThemeEngine, type Season } from '../ThemeEngine';
import { getThemeEngine } from '../ThemeEngine';

interface ThemeSwitcherProps {
  className?: string;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  engine?: LiquidGlassThemeEngine;
}

const SEASONS: { value: Season; label: string; emoji: string }[] = [
  { value: 'fall', label: 'Fall - Amber Drift', emoji: '🍂' },
  { value: 'winter', label: 'Winter - Frosted Silence', emoji: '❄️' },
  { value: 'spring', label: 'Spring - Petal Bloom', emoji: '🌸' },
  { value: 'summer', label: 'Summer - Solar Wave', emoji: '☀️' },
];

export function ThemeSwitcher({
  className,
  position = 'top-right',
  engine,
}: ThemeSwitcherProps) {
  const [currentSeason, setCurrentSeason] = React.useState<Season | null>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const themeEngine = React.useRef<LiquidGlassThemeEngine>(
    engine || getThemeEngine()
  );

  // Load persisted season on mount
  React.useEffect(() => {
    const persisted = themeEngine.current.loadPersistedSeason();
    if (persisted) {
      setCurrentSeason(persisted);
    } else {
      // Default to current season from engine or fall
      const season = themeEngine.current.getCurrentSeason() || 'fall';
      setCurrentSeason(season);
      themeEngine.current.setSeason(season);
    }

    // Initialize engine if not already done
    if (!themeEngine.current.getCurrentSeason()) {
      themeEngine.current.init();
    }

    // Check reduced motion preference
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);

      const handler = (e: MediaQueryListEvent) => {
        setReducedMotion(e.matches);
      };
      mediaQuery.addEventListener('change', handler);

      return () => {
        mediaQuery.removeEventListener('change', handler);
      };
    }
  }, []);

  const handleSeasonChange = (season: Season) => {
    setCurrentSeason(season);
    themeEngine.current.setSeason(season);
  };

  const positionClasses: Record<typeof position, string> = {
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
  };

  return (
    <div
      className={cn(
        'fixed z-50 flex items-center gap-2',
        positionClasses[position],
        className
      )}
      role="region"
      aria-label="Theme switcher"
    >
      {/* Reduced motion indicator */}
      {reducedMotion && (
        <div
          className="flex items-center gap-1 rounded-full bg-background/80 px-2 py-1 text-xs text-muted-foreground backdrop-blur-sm border border-border/50"
          title="Reduced motion mode active"
          aria-label="Reduced motion enabled"
        >
          <Sparkles className="h-3 w-3" />
          <span className="sr-only">Reduced motion enabled</span>
        </div>
      )}

      {/* Theme selector */}
      <div className="relative">
        <Select
          value={currentSeason || undefined}
          onValueChange={handleSeasonChange}
        >
          <SelectTrigger
            className={cn(
              'w-[180px] h-9 bg-background/80 backdrop-blur-sm border-border/50',
              'hover:bg-background/90 transition-all duration-200',
              'focus:ring-2 focus:ring-ring focus:ring-offset-2'
            )}
            aria-label="Select season theme"
          >
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 opacity-70" />
              <SelectValue placeholder="Select season" />
            </div>
          </SelectTrigger>
          <SelectContent
            className="min-w-[200px]"
            position="popper"
            side={position.includes('top') ? 'bottom' : 'top'}
            sideOffset={8}
          >
            {SEASONS.map((season) => (
              <SelectItem
                key={season.value}
                value={season.value}
                className="cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span>{season.emoji}</span>
                  <span>{season.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}