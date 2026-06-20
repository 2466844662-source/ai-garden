import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

type OneKeyButtonVariant = 'primary' | 'secondary' | 'ghost';

export function OneKeyButton({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: OneKeyButtonVariant }) {
  const variantClass =
    variant === 'secondary' ? 'btn-secondary' : variant === 'ghost' ? 'btn-ghost' : 'btn-primary';

  return <button className={`${variantClass} ${className}`} {...props} />;
}

export function OneKeyCard({
  interactive = false,
  selected = false,
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement> & { interactive?: boolean; selected?: boolean }) {
  return (
    <div
      className={`surface-card ${
        interactive ? 'transition-colors duration-200 hover:border-app-primary/[0.35] hover:bg-white' : ''
      } ${
        selected ? 'border-app-primary bg-app-primary/[0.08] ring-2 ring-app-primary/15 animate-reveal' : ''
      } ${className}`}
      {...props}
    />
  );
}

export function OneKeyChoice({
  selected,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; children: ReactNode }) {
  return (
    <button
      className={`min-h-11 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-colors duration-200 ${
        selected
          ? 'border-app-primary bg-app-primary/[0.08] text-app-text ring-2 ring-app-primary/15'
          : 'border-app-border/[0.12] bg-app-surface text-app-muted hover:border-app-primary/45 hover:bg-white hover:text-app-text'
      } ${className}`}
      aria-pressed={selected}
      {...props}
    >
      {children}
    </button>
  );
}

export function OneKeySheet({
  open,
  title,
  children,
  className = '',
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  if (!open) return null;

  return (
    <div className={`glass-panel fixed inset-x-4 bottom-4 z-50 p-5 animate-reveal sm:mx-auto sm:max-w-lg ${className}`} role="dialog" aria-modal="true" aria-label={title}>
      <h2 className="text-lg font-bold text-app-text">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}
