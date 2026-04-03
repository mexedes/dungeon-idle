const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** Format large numbers with suffix: 1500 → "1.50K" */
export function formatNumber(value: number): string {
  if (value < 1000) return Math.floor(value).toString();
  const tier = Math.floor(Math.log10(Math.abs(value)) / 3);
  const capped = Math.min(tier, SUFFIXES.length - 1);
  const scaled = value / Math.pow(1000, capped);
  return `${scaled.toFixed(2)}${SUFFIXES[capped]}`;
}

/** Format seconds into human-readable duration. */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}h ${rem}m`;
}
