import type { ReactNode } from 'react';

/* ================================================================
   Spinner - Animated loading spinner
   ================================================================ */

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-full border-[var(--color-border)] border-t-[var(--color-primary)] animate-spin ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

/* ================================================================
   LoadingOverlay - Full-area overlay with spinner + message
   ================================================================ */

interface LoadingOverlayProps {
  message?: string;
}

export function LoadingOverlay({ message }: LoadingOverlayProps) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[var(--color-bg)]/80 backdrop-blur-sm rounded-lg">
      <Spinner size="lg" />
      {message && (
        <p className="mt-4 text-sm font-medium text-[var(--color-text-secondary)]">
          {message}
        </p>
      )}
    </div>
  );
}

/* ================================================================
   ErrorMessage - Error display with optional retry button
   ================================================================ */

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorMessage({
  title,
  message,
  onRetry,
  retryLabel = 'Retry',
}: ErrorMessageProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-6 text-center">
      <svg
        className="w-10 h-10 text-[var(--color-accent)]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
        />
      </svg>
      {title && (
        <h3 className="text-base font-semibold text-[var(--color-accent)]">{title}</h3>
      )}
      <p className="text-sm text-[var(--color-text-secondary)] max-w-md">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-4 py-2 text-sm font-medium rounded-md bg-[var(--color-accent)] text-white hover:opacity-90 transition-opacity cursor-pointer"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

/* ================================================================
   Badge - Small colored pill / badge
   ================================================================ */

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'primary' | 'accent' | 'success' | 'muted';
  className?: string;
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const variantClasses: Record<string, string> = {
    default:
      'bg-[var(--color-border)] text-[var(--color-text)]',
    primary:
      'bg-[var(--color-primary)]/15 text-[var(--color-primary)]',
    accent:
      'bg-[var(--color-accent)]/15 text-[var(--color-accent)]',
    success:
      'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    muted:
      'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ================================================================
   EmptyState - Placeholder for empty / no-data states
   ================================================================ */

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {icon ?? (
        <svg
          className="w-16 h-16 text-[var(--color-border)] mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
          />
        </svg>
      )}
      <h3 className="text-lg font-semibold text-[var(--color-text)]">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-[var(--color-text-secondary)] max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
