/**
 * ThemeDebugPanel - Development-only debug panel
 * Shows current season, FPS estimate, reduced motion state
 * Only renders when NODE_ENV === 'development'
 */
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Bug, Monitor, Zap, Eye } from 'lucide-react';
import { getThemeEngine, type Season } from '../ThemeEngine';

export interface ThemeDebugPanelProps {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}

export function ThemeDebugPanel({
  position = 'bottom-left',
  className,
}: ThemeDebugPanelProps) {
  // Only render in development
  if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'development') {
    return null;
  }

  const [currentSeason, setCurrentSeason] = React.useState<Season | null>(null);
  const [fps, setFps] = React.useState<number>(60);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [mode, setMode] = React.useState<'magic' | 'realistic'>('magic');
  const [isOpen, setIsOpen] = React.useState(false);

  const themeEngine = React.useRef(getThemeEngine());

  // Update debug info periodically
  React.useEffect(() => {
    const updateDebugInfo = () => {
      const engine = themeEngine.current;
      setCurrentSeason(engine.getCurrentSeason());
      setMode(engine.getCurrentMode());

      // Get FPS from particles effect
      const particlesEffect = engine.getParticlesEffect();
      if (particlesEffect) {
        setFps(Math.round(particlesEffect.getFPS()));
      }

      // Check reduced motion
      if (typeof window !== 'undefined' && window.matchMedia) {
        setReducedMotion(
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        );
      }
    };

    updateDebugInfo();
    const interval = setInterval(updateDebugInfo, 1000); // Update every second

    // Also listen for season changes
    const checkInterval = setInterval(updateDebugInfo, 100);

    return () => {
      clearInterval(interval);
      clearInterval(checkInterval);
    };
  }, []);

  const positionClasses: Record<typeof position, string> = {
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
  };

  const seasonEmoji: Record<Season, string> = {
    fall: '🍂',
    winter: '❄️',
    spring: '🌸',
    summer: '☀️',
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          'fixed z-[100] p-2 bg-background/80 backdrop-blur-sm border border-border rounded-lg shadow-lg',
          'hover:bg-background transition-colors',
          positionClasses[position],
          className
        )}
        aria-label="Open theme debug panel"
      >
        <Bug className="h-4 w-4 text-muted-foreground" />
      </button>
    );
  }

  return (
    <div
      className={cn(
        'fixed z-[100] bg-background/90 backdrop-blur-md border border-border rounded-lg shadow-xl p-4 min-w-[280px]',
        positionClasses[position],
        className
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bug className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Theme Debug</h3>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close debug panel"
        >
          ×
        </button>
      </div>

      <div className="space-y-3 text-xs">
        {/* Current Season */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="h-3 w-3 text-muted-foreground" />
            <span className="text-muted-foreground">Season:</span>
          </div>
          <span className="font-medium">
            {currentSeason ? (
              <>
                {seasonEmoji[currentSeason]} {currentSeason}
              </>
            ) : (
              'None'
            )}
          </span>
        </div>

        {/* Mode */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-3 w-3 text-muted-foreground" />
            <span className="text-muted-foreground">Mode:</span>
          </div>
          <span className="font-medium">{mode}</span>
        </div>

        {/* FPS */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-3 w-3 text-muted-foreground" />
            <span className="text-muted-foreground">FPS:</span>
          </div>
          <span
            className={cn(
              'font-medium',
              fps < 30 ? 'text-destructive' : fps < 50 ? 'text-yellow-500' : 'text-green-500'
            )}
          >
            {fps}
          </span>
        </div>

        {/* Reduced Motion */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-3 w-3 text-muted-foreground" />
            <span className="text-muted-foreground">Reduced Motion:</span>
          </div>
          <span
            className={cn(
              'font-medium',
              reducedMotion ? 'text-yellow-500' : 'text-green-500'
            )}
          >
            {reducedMotion ? 'Yes' : 'No'}
          </span>
        </div>
      </div>
    </div>
  );
}