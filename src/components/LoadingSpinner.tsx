import { useT } from '@/lib/i18n';

interface LoadingSpinnerProps {
  message?: string;
  subMessage?: string;
}

export default function LoadingSpinner({
  message = 'Loading...',
  subMessage,
}: LoadingSpinnerProps) {
  const t = useT();
  const steps = [t.studio.readingSunlight, t.studio.matchingClimate, t.studio.composingLayers];

  return (
    <div className="editorial-card overflow-hidden px-6 py-10" role="status" aria-live="polite">
      <div className="flex flex-col items-center justify-center gap-5 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-app-primary/20 bg-app-primary/[0.15] text-app-primary">
          <div className="h-6 w-6 rounded-full border-2 border-app-primary border-t-transparent animate-spin" />
        </div>

        <div>
          <p className="font-semibold text-app-text">{message}</p>
          {subMessage && (
            <p className="mt-1 text-sm text-app-muted">{subMessage}</p>
          )}
        </div>
      </div>

      <div className="mt-7 grid gap-2" aria-hidden="true">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-3 rounded-[1rem] border border-white/10 bg-white/[0.08] px-3 py-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-app-primary/[0.15] text-[11px] font-semibold text-app-primary">{index + 1}</span>
            <span className="flex-1 text-left text-xs font-bold text-app-muted">{step}</span>
            <span className="h-1.5 w-14 overflow-hidden rounded-full bg-app-border/[0.15]">
              <span className="block h-full w-2/3 rounded-full bg-app-primary animate-shimmer" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
