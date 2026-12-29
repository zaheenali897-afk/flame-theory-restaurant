"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main className="grid min-h-[80svh] content-center gap-6 px-(--gutter) pt-28"><h1 className="max-w-[14ch] text-[clamp(3rem,9vw,8rem)]">The kitchen dropped something.</h1><p className="reading">This page did not load. Nothing you ordered or booked has been lost.</p><button type="button" onClick={reset} className="btn justify-self-start">Load the page again</button></main>;
}
