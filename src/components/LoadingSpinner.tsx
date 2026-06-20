interface LoadingSpinnerProps {
  message?: string;
  subMessage?: string;
  steps?: string[];
  currentStep?: number;
}

export default function LoadingSpinner({
  message = 'Loading...',
  subMessage,
  steps,
  currentStep = 0,
}: LoadingSpinnerProps) {
  return (
    <div className="editorial-card overflow-hidden px-6 py-10" role="status" aria-live="polite">
      <div className="flex flex-col items-center justify-center gap-5 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-app-primary/20 bg-app-primary/[0.08] text-app-primary">
          <div className="h-6 w-6 rounded-full border-2 border-app-primary border-t-transparent animate-spin" />
        </div>

        <div>
          <p className="font-semibold text-app-text">{message}</p>
          {subMessage && (
            <p className="mt-1 text-sm text-app-muted">{subMessage}</p>
          )}
        </div>
      </div>

      <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-app-border/[0.12]" aria-hidden="true">
        <span className="block h-full w-1/3 animate-shimmer rounded-full bg-app-primary" />
      </div>
      {steps && steps.length > 0 && <div className="mt-5 grid gap-2">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-3 rounded-[1rem] border border-app-border/[0.10] bg-app-border/[0.03] px-3 py-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${index < currentStep ? 'bg-app-primary text-white' : index === currentStep ? 'border border-app-primary text-app-primary' : 'bg-app-border/[0.08] text-app-muted'}`}>
              {index < currentStep ? '✓' : index + 1}
            </span>
            <span className={`flex-1 text-left text-xs font-semibold ${index === currentStep ? 'text-app-text' : 'text-app-muted'}`}>{step}</span>
          </div>
        ))}
      </div>}
    </div>
  );
}
