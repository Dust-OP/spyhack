export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 36" fill="none" aria-hidden="true">
      <path d="M16 2 30 8v9q0 10-14 17Q2 27 2 17V8Z" stroke="currentColor" strokeWidth="2" />
      <path d="m9 13 7 11 7-11Z" stroke="currentColor" strokeWidth="1.5" />
      {[9, 23, 16].map((x) => <circle key={x} cx={x} cy={x === 16 ? 24 : 13} r="2.5" fill="currentColor" />)}
    </svg>
  );
}
