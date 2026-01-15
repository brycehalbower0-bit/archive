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

/**
 * Hand-drawn style Home icon
 */
export function HomeIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 0 0 1 1h3m10-11l2 2m-2-2v10a1 1 0 0 1-1 1h-3m-6 0a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1m-6 0h6" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Back/Arrow Left icon
 */
export function BackIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M19 12H5M12 19l-7-7 7-7" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Forward/Arrow Right icon
 */
export function ForwardIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M5 12h14M12 5l7 7-7 7" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Success/Check icon
 */
export function SuccessIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <circle cx="12" cy="12" r="10" strokeWidth="2.5" fill="currentColor" opacity="0.1" />
      <path d="M9 12l2 2 4-4" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Error/X icon
 */
export function ErrorIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <circle cx="12" cy="12" r="10" strokeWidth="2.5" fill="currentColor" opacity="0.1" />
      <path d="M15 9l-6 6M9 9l6 6" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Warning/Alert icon
 */
export function WarningIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        fill="currentColor"
        opacity="0.1"
      />
      <path d="M12 9v4M12 17h.01" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Pause icon
 */
export function PauseIcon({ size = 24, className, animated }: { 
  size?: number; 
  className?: string;
  animated?: boolean;
}) {
  return (
    <CustomIcon size={size} className={className} animated={animated}>
      <rect x="6" y="4" width="4" height="16" rx="1" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="14" y="4" width="4" height="16" rx="1" strokeWidth="2.5" strokeLinecap="round" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Stop icon
 */
export function StopIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      <rect x="6" y="6" width="12" height="12" rx="1" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        fill="currentColor"
        opacity="0.2"
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Refresh icon
 */
export function RefreshIcon({ size = 24, className, animated }: { 
  size?: number; 
  className?: string;
  animated?: boolean;
}) {
  return (
    <CustomIcon size={size} className={className} animated={animated}>
      <path d="M23 4v6h-6M1 20v-6h6M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </CustomIcon>
  );
}
