import React from 'react';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-gradient-to-r from-primary to-secondary text-white hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.02]',
  secondary: 'bg-dark-600 text-white border border-glass-border hover:bg-dark-500',
  ghost: 'bg-transparent text-gray-300 hover:bg-glass-hover hover:text-white',
  danger: 'bg-gradient-to-r from-accent-rose to-red-600 text-white hover:shadow-lg hover:shadow-accent-rose/25 hover:scale-[1.02]',
  success: 'bg-gradient-to-r from-accent-emerald to-green-600 text-white hover:shadow-lg hover:shadow-accent-emerald/25 hover:scale-[1.02]',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-xl',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  icon: Icon,
  ...props
}) {
  return (
    <button
      className={`
        inline-flex items-center justify-center gap-2 font-semibold
        transition-all duration-200 ease-out cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${className}
      `}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : Icon ? (
        <Icon className="w-4 h-4" />
      ) : null}
      {children}
    </button>
  );
}
