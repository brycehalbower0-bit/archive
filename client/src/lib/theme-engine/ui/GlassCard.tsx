/**
 * GlassCard - Reusable glass card component with liquid glass styling
 * Applies liquid glass via CSS variables with hover/press states and shimmer effects
 * Ensures text legibility with proper contrast
 */
import * as React from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { extraSmoothSpring } from '@/lib/motion-presets';
import { useHoverAnimation } from '@/hooks/use-animations';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  enableHover?: boolean;
  glassMaterial?: 'primary' | 'secondary' | 'accent';
  shimmer?: boolean;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  (
    {
      className,
      enableHover = true,
      glassMaterial = 'primary',
      shimmer = true,
      children,
      onMouseEnter,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const hoverAnimation = enableHover ? useHoverAnimation(1.02) : null;
    const [isHovered, setIsHovered] = React.useState(false);

    const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
      setIsHovered(true);
      onMouseEnter?.(e);
      hoverAnimation?.onMouseEnter(e);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
      setIsHovered(false);
      onMouseLeave?.(e);
      hoverAnimation?.onMouseLeave(e);
    };

    const cardClasses = cn(
      // Base glass styles
      'lg-glass-card',
      `liquidglass-${glassMaterial}`,
      'glass-caustics',
      'glass-highlight',
      // Layout
      'relative rounded-2xl border',
      'text-card-foreground shadow-xl',
      'transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]',
      // Glass properties via CSS variables
      'backdrop-blur-[var(--lg-blur,20px)]',
      'bg-[rgba(255,255,255,var(--lg-opacity,0.85))]',
      'border-[var(--lg-border-glow,rgba(255,255,255,0.2))]',
      // Hover effects
      enableHover && 'hover:shadow-2xl hover:border-[var(--lg-accent,243_75%_59%)/0.4]',
      // Text legibility
      'text-foreground [color-scheme:light] dark:[color-scheme:dark]',
      className
    );

    const shimmerClasses = cn(
      'absolute inset-0 rounded-2xl pointer-events-none overflow-hidden',
      'opacity-0 transition-opacity duration-500',
      isHovered && shimmer && 'opacity-100'
    );

    if (enableHover && hoverAnimation) {
      return (
        <motion.div
          ref={ref}
          className={cardClasses}
          style={{ scale: hoverAnimation.scale }}
          transition={extraSmoothSpring}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          {...props}
        >
          {/* Shimmer effect overlay */}
          {shimmer && (
            <div
              className={shimmerClasses}
              aria-hidden="true"
            >
              <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                style={{
                  transform: `translateX(${isHovered ? '100%' : '-100%'})`,
                  transition: 'transform 1s ease-in-out',
                  animation: isHovered ? 'shimmer 2s ease-in-out infinite' : undefined,
                }}
              />
            </div>
          )}
          <div className="relative z-10">{children}</div>
        </motion.div>
      );
    }

    return (
      <div
        ref={ref}
        className={cardClasses}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        {/* Shimmer effect overlay */}
        {shimmer && (
          <div className={shimmerClasses} aria-hidden="true">
            <div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              style={{
                transform: `translateX(${isHovered ? '100%' : '-100%'})`,
                transition: 'transform 1s ease-in-out',
              }}
            />
          </div>
        )}
        <div className="relative z-10">{children}</div>
      </div>
    );
  }
);

GlassCard.displayName = 'GlassCard';

// Glass card sub-components (consistent with existing Card component)
export const GlassCardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6', className)}
    {...props}
  />
));
GlassCardHeader.displayName = 'GlassCardHeader';

export const GlassCardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('text-2xl font-semibold leading-none tracking-tight', className)}
    {...props}
  />
));
GlassCardTitle.displayName = 'GlassCardTitle';

export const GlassCardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
GlassCardDescription.displayName = 'GlassCardDescription';

export const GlassCardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
GlassCardContent.displayName = 'GlassCardContent';

export const GlassCardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
GlassCardFooter.displayName = 'GlassCardFooter';