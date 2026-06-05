interface LoadingSpinnerProps {
  message?: string;
  subMessage?: string;
}

export default function LoadingSpinner({
  message = 'Loading...',
  subMessage,
}: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      {/* Spinner */}
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-4 border-garden-100" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-garden-500 animate-spin" />
      </div>

      {/* Messages */}
      <div className="text-center">
        <p className="text-gray-700 font-medium">{message}</p>
        {subMessage && (
          <p className="text-gray-400 text-sm mt-1">{subMessage}</p>
        )}
      </div>
    </div>
  );
}
