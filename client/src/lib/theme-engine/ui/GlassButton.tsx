/**
 * GlassButton - Glass-styled button component with shimmer effects
 * Provides hover shimmer and press feedback while respecting reduced motion
 */
import * as React from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { extraSmoothSpring } from '@/lib/motion-presets';
import { useMicroInteraction } from '@/hooks/use-animations';
import { Button, type ButtonProps } from '@/components/ui/button';

export interface GlassButtonProps extends ButtonProps {
  shimmer?: boolean;
  glassMaterial?: 'primary' | 'secondary' | 'accent';
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      shimmer = true,
      glassMaterial = 'primary',
      variant = 'default',
      children,
      onMouseEnter,
      onMouseLeave,
      onMouseDown,
      onMouseUp,
      ...props
    },
    ref
  ) => {
    const microInteraction = useMicroInteraction();
    const [isHovered, setIsHovered] = React.useState(false);
    const [reducedMotion, setReducedMotion] = React.useState(false);

    // Check reduced motion preference
    React.useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) {
        return;
      }

      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);

      const handler = (e: MediaQueryListEvent) => {
        setReducedMotion(e.matches);
      };
      mediaQuery.addEventListener('change', handler);

      return () => {
        mediaQuery.removeEventListener('change', handler);
      };
    }, []);

    const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(true);
      onMouseEnter?.(e);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(false);
      onMouseLeave?.(e);
      microInteraction.onMouseLeave(e);
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
      onMouseDown?.(e);
      microInteraction.onMouseDown(e);
    };

    const handleMouseUp = (e: React.MouseEvent<HTMLButtonElement>) => {
      onMouseUp?.(e);
      microInteraction.onMouseUp(e);
    };

    const buttonClasses = cn(
      // Glass styles
      `lg-glass-button`,
      `liquidglass-${glassMaterial}`,
      // Glass properties
      'backdrop-blur-[var(--lg-blur,20px)]',
      'border-[var(--lg-border-glow,rgba(255,255,255,0.2))]',
      // Hover effects
      'hover:shadow-lg hover:border-[var(--lg-accent,243_75%_59%)/0.4]',
      'relative overflow-hidden',
      className
    );

    const shimmerClasses = cn(
      'absolute inset-0 pointer-events-none',
      'opacity-0 transition-opacity duration-300',
      isHovered && shimmer && !reducedMotion && 'opacity-100'
    );

    return (
      <motion.button
        ref={ref}
        className={buttonClasses}
        style={{ scale: microInteraction.scale }}
        transition={extraSmoothSpring}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        {...props}
      >
        {/* Shimmer effect overlay */}
        {shimmer && !reducedMotion && (
          <div
            className={shimmerClasses}
            aria-hidden="true"
          >
            <div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              style={{
                transform: `translateX(${isHovered ? '100%' : '-100%'})`,
                transition: 'transform 0.6s ease-in-out',
              }}
            />
          </div>
        )}
        <span className="relative z-10">{children}</span>
      </motion.button>
    );
  }
);

GlassButton.displayName = 'GlassButton';