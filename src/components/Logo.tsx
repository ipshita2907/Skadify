// Minimal monochrome mark: a little pegboard (rounded square + peg dots).
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="17" height="17" rx="5.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.4" cy="8.4" r="1.25" fill="currentColor" />
      <circle cx="13.6" cy="8.4" r="1.25" fill="currentColor" />
      <circle cx="8.4" cy="13.6" r="1.25" fill="currentColor" />
      <circle cx="13.6" cy="13.6" r="1.25" fill="currentColor" />
    </svg>
  );
}
