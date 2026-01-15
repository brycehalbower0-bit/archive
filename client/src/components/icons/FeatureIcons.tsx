/**
 * Custom Feature Icons
 * Hand-drawn style icons for app features
 */

import { CustomIcon } from "./CustomIcon";

/**
 * Hand-drawn style Play icon
 */
export function PlayIcon({ size = 24, className, animated }: { 
  size?: number; 
  className?: string;
  animated?: boolean;
}) {
  return (
    <CustomIcon size={size} className={className} animated={animated}>
      <path d="M8 5v14l11-7z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Settings icon
 */
export function SettingsIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <circle cx="12" cy="12" r="3" strokeWidth="2" />
      <path d="M12 1v6m0 6v6M5.64 5.64l4.24 4.24m4.24 4.24l4.24 4.24M1 12h6m6 0h6M5.64 18.36l4.24-4.24m4.24-4.24l4.24-4.24" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Trophy icon
 */
export function TrophyIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2m16 0h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2M6 9v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9M6 9h12" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="2" fill="currentColor" opacity="0.3" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Star icon
 */
export function StarIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        fill="currentColor"
        opacity="0.2"
      />
    </CustomIcon>
  );
}
