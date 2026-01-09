import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { UserResponse } from "@shared/routes"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Checks if a user should see detailed error messages.
 * Only tester, admin roles, or username "dev" can see detailed errors.
 */
export function canSeeDetailedErrors(user: UserResponse | null): boolean {
  if (!user) return false;
  return user.role === "tester" || user.role === "admin" || user.username === "dev";
}

/**
 * Sanitizes error messages for non-tester/dev/admin users.
 * Returns generic error messages for regular users.
 */
export function sanitizeErrorMessage(errorMessage: string, user: UserResponse | null): string {
  if (canSeeDetailedErrors(user)) {
    return errorMessage;
  }

  // Generic error messages for regular users
  const lowerMessage = errorMessage.toLowerCase();
  
  // Authentication errors
  if (lowerMessage.includes('401') || lowerMessage.includes('not authenticated') || lowerMessage.includes('invalid username') || lowerMessage.includes('invalid password')) {
    return 'Invalid credentials. Please check your username and password.';
  }
  
  // Network/timeout errors
  if (lowerMessage.includes('timeout') || lowerMessage.includes('network') || lowerMessage.includes('fetch')) {
    return 'Connection error. Please check your internet connection and try again.';
  }
  
  // Rate limiting
  if (lowerMessage.includes('429') || lowerMessage.includes('too many')) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  
  // Server errors
  if (lowerMessage.includes('500') || lowerMessage.includes('server error')) {
    return 'An error occurred. Please try again later.';
  }
  
  // Not found errors
  if (lowerMessage.includes('404') || lowerMessage.includes('not found')) {
    return 'The requested resource was not found.';
  }
  
  // Validation errors
  if (lowerMessage.includes('400') || lowerMessage.includes('validation')) {
    return 'Invalid input. Please check your data and try again.';
  }
  
  // Generic fallback
  return 'An error occurred. Please try again.';
}
