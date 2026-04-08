/**
 * Minimal date utility to avoid adding a heavy dependency.
 * Returns a human-readable "distance" string, e.g. "in 2 hours", "3 days ago".
 */
export function formatDistanceToNow(timestampMs: number): string {
  const diffMs = timestampMs - Date.now();
  const absDiff = Math.abs(diffMs);

  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours   = Math.floor(minutes / 60);
  const days    = Math.floor(hours   / 24);

  let label: string;
  if (days > 0)         label = `${days}d`;
  else if (hours > 0)   label = `${hours}h`;
  else if (minutes > 0) label = `${minutes}m`;
  else                  label = `${seconds}s`;

  return diffMs > 0 ? `in ${label}` : `${label} ago`;
}
