import HelmMark from "./HelmMark";

export function LoadingScreen({ message }) {
  return (
    <div className="min-h-screen bg-helm-bg text-helm-text flex flex-col items-center justify-center gap-4 px-6">
      <HelmMark size={40} className="text-helm-gold animate-pulse" />
      <p className="font-mono text-sm text-helm-muted text-center">{message}</p>
    </div>
  );
}

export function ErrorScreen({ error, onRetry }) {
  return (
    <div className="min-h-screen bg-helm-bg text-helm-text flex flex-col items-center justify-center gap-4 px-6 text-center">
      <HelmMark size={40} className="text-helm-loss" />
      <p className="font-display text-xl tracking-wide">Couldn't load the league</p>
      <p className="text-sm text-helm-muted max-w-sm">
        {error?.message || "Sleeper's API didn't respond. Check your connection and try again."}
      </p>
      <button
        onClick={onRetry}
        className="mt-2 px-4 py-2 rounded-full bg-helm-gold text-helm-bg text-sm font-semibold hover:bg-helm-goldDim transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
