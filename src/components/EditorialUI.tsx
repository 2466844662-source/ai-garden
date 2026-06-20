import type { HTMLAttributes, ReactNode } from 'react';

export function PageIntro({
  eyebrow,
  title,
  copy,
  align = 'left',
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  copy?: ReactNode;
  align?: 'left' | 'center';
  children?: ReactNode;
}) {
  return (
    <div className={`mb-6 ${align === 'center' ? 'mx-auto max-w-3xl text-center' : ''}`}>
      <p className="section-eyebrow">{eyebrow}</p>
      <h1 className="editorial-title mt-2">{title}</h1>
      {copy && <p className={`section-copy ${align === 'center' ? 'mx-auto' : ''}`}>{copy}</p>}
      {children}
    </div>
  );
}

export function EditorialCard({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`editorial-card ${className}`} {...props}>
      {children}
    </div>
  );
}

export function ActionBar({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`bottom-action-bar ${className}`}>{children}</div>;
}

export function IconGlyph({
  name,
  className = 'h-5 w-5',
}: {
  name: 'arrow-left' | 'arrow-right' | 'check' | 'leaf' | 'location' | 'upload' | 'sparkle' | 'image' | 'refresh' | 'file' | 'globe' | 'logout' | 'close';
  className?: string;
}) {
  const shared = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {name === 'arrow-left' && <path {...shared} d="M19 12H5m7 7-7-7 7-7" />}
      {name === 'arrow-right' && <path {...shared} d="M5 12h14m-7-7 7 7-7 7" />}
      {name === 'check' && <path {...shared} d="m5 13 4 4L19 7" />}
      {name === 'leaf' && (
        <>
          <path {...shared} d="M5 21c9-1 14-7 14-18C10 4 5 9 5 18v3Z" />
          <path {...shared} d="M5 18c4-5 8-8 14-12" />
        </>
      )}
      {name === 'location' && (
        <>
          <path {...shared} d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z" />
          <circle cx="12" cy="10" r="2.5" {...shared} />
        </>
      )}
      {name === 'upload' && <path {...shared} d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m14-7-5-5-5 5m5-5v12" />}
      {name === 'sparkle' && <path {...shared} d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Zm6 12 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z" />}
      {name === 'image' && <path {...shared} d="M4 5h16v14H4zM8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm12 6-5-5L6 19" />}
      {name === 'refresh' && <path {...shared} d="M3 12a9 9 0 0 1 15.4-6.4L21 8m0-5v5h-5M21 12A9 9 0 0 1 5.6 18.4L3 16m0 5v-5h5" />}
      {name === 'file' && <path {...shared} d="M5 3h10l4 4v14H5V3Zm10 0v5h5M8 16c2-2.5 5-3 8-1" />}
      {name === 'globe' && (
        <>
          <circle cx="12" cy="12" r="9" {...shared} />
          <path {...shared} d="M3 12h18M12 3c2.3 2.6 3.5 5.6 3.5 9S14.3 18.4 12 21c-2.3-2.6-3.5-5.6-3.5-9S9.7 5.6 12 3Z" />
        </>
      )}
      {name === 'logout' && <path {...shared} d="M9 21H5a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h4m7 14 5-5-5-5m5 5H9" />}
      {name === 'close' && <path {...shared} d="M18 6 6 18M6 6l12 12" />}
    </svg>
  );
}

export function IconLabel({
  icon,
  children,
  className = '',
}: {
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-app-border/10 bg-app-surface/80 px-4 text-sm font-semibold text-app-muted shadow-paper-sm ${className}`}>
      {icon}
      {children}
    </span>
  );
}
