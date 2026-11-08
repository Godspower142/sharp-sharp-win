import React from 'react';

export type ToastType = 'info' | 'success' | 'danger' | 'loading';

export interface ToastProps {
  type?: ToastType;
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
}

export function Toast({
  type = 'info',
  title,
  message,
  onClose,
  className = '',
}: ToastProps) {
  const typeStyles: Record<
    ToastType,
    { bg: string; border: string; text: string; icon: React.ReactNode }
  > = {
    info: {
      bg: 'bg-white',
      border: 'border-purple-200',
      text: 'text-ink',
      icon: (
        <svg
          className="w-5 h-5 text-purple-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    success: {
      bg: 'bg-white',
      border: 'border-green-200',
      text: 'text-ink',
      icon: (
        <svg
          className="w-5 h-5 text-success"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    danger: {
      bg: 'bg-white',
      border: 'border-red-200',
      text: 'text-ink',
      icon: (
        <svg
          className="w-5 h-5 text-danger"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    loading: {
      bg: 'bg-white',
      border: 'border-purple-200',
      text: 'text-ink',
      icon: (
        <svg
          className="animate-spin w-5 h-5 text-purple-700"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      ),
    },
  };

  const style = typeStyles[type];

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-card shadow-soft p-4 border ${style.border} ${style.bg} flex items-start gap-3 max-w-sm w-full ${className}`}
    >
      <div className="shrink-0 pt-0.5">{style.icon}</div>
      <div className="flex-1 min-w-0">
        {title && <h5 className="font-bold text-sm text-ink mb-0.5">{title}</h5>}
        <p className="text-sm text-muted">{message}</p>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center text-muted hover:text-ink transition-colors"
          aria-label="Dismiss notification"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

