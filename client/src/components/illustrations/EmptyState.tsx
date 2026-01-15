/**
 * Empty State Illustrations
 * Custom illustrations for empty states
 */

import React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

/**
 * EmptyState - Hand-drawn style empty state illustration
 */
export function EmptyState({ title, description, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-12 text-center", className)}>
      <svg
        width="200"
        height="200"
        viewBox="0 0 200 200"
        fill="none"
        className="mb-6 opacity-50"
      >
        {/* Hand-drawn style box */}
        <path
          d="M40 60 L160 60 L160 140 L40 140 Z"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Hand-drawn style lines inside */}
        <path
          d="M60 80 L140 80 M60 100 L140 100 M60 120 L100 120"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.5"
        />
      </svg>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

/**
 * LoadingState - Organic loading illustration
 */
export function LoadingState({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-12", className)}>
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        className="animate-spin"
      >
        <circle
          cx="40"
          cy="40"
          r="30"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          strokeDasharray="60 20"
          strokeLinecap="round"
          opacity="0.3"
        />
        <circle
          cx="40"
          cy="40"
          r="30"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          strokeDasharray="20 60"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
