'use client';

import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'cta' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  children?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isError = false,
  errorMessage,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseClasses =
    'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500 disabled:opacity-50 disabled:cursor-not-allowed select-none';

  // Radius is 12px for buttons per Design.md §1
  const radiusClass = 'rounded-btn';

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs',
    md: 'min-h-[44px] px-4 py-2 text-sm', // 44px min touch target
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-purple-700 text-white hover:bg-purple-900 active:bg-purple-950 focus-visible:ring-purple-700',
    secondary:
      'border-2 border-purple-700 text-purple-700 bg-transparent hover:bg-purple-100 active:bg-purple-200',
    cta:
      'bg-yellow-400 text-purple-900 font-bold hover:bg-yellow-500 active:bg-yellow-600 shadow-soft',
    danger:
      'bg-danger text-white hover:bg-red-700 active:bg-red-800 focus-visible:ring-danger',
  };

  if (isError) {
    return (
      <div className="inline-flex flex-col items-center">
        <button
          className={`${baseClasses} ${radiusClass} ${sizeClasses[size]} border-2 border-danger text-danger bg-red-50 cursor-not-allowed ${className}`}
          disabled
          data-invalid="true"
          {...props}
        >
          <span className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-danger"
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
            {errorMessage || 'Action failed'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <button
      className={`${baseClasses} ${radiusClass} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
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
          Loading...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
