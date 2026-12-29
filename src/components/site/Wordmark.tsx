/** The logo: letters widen left to right, the way a bar of metal grows as it heats. */
export function Wordmark({ text, className = "" }: { text: string; className?: string }) {
  const letters = [...text];
  return (
    <span className={`inline-block whitespace-nowrap font-black leading-none tracking-[-0.02em] ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{letters.map((l, i) => <span key={i} style={{ fontStretch: `${62 + (63 * i) / Math.max(1, letters.length - 1)}%` }}>{l}</span>)}</span>
    </span>
  );
}
