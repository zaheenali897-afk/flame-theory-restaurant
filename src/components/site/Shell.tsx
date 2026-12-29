/** Heading and spacing for the fast, functional pages: cart, checkout, account. */
export function Shell({ title, intro, children, narrow }: { title: string; intro?: React.ReactNode; children: React.ReactNode; narrow?: boolean }) {
  return <div className={`px-(--gutter) pb-28 pt-[calc(var(--header)+clamp(28px,5vw,72px))] ${narrow ? "mx-auto max-w-[34rem] !px-5" : "mx-auto max-w-[1440px]"}`}><h1 className={`heat-in ${narrow ? "text-[clamp(2.8rem,9vw,4.4rem)]" : "text-[clamp(3rem,8vw,7rem)]"}`}>{title}</h1>{intro && <div className="reading mt-4">{intro}</div>}<div className="mt-10">{children}</div></div>;
}
