"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { Result } from "@/lib/action";

/** A button that runs one server action, asks first when it cannot be undone, and shows what happened. */
export function ActionButton({ action, confirm, children, className = "btn btn-sm", onDone, disabled, ...rest }: Omit<React.ComponentProps<"button">, "onClick"> & { action: () => Promise<Result<unknown>>; confirm?: string; onDone?: (d: unknown) => void }) {
  const [pending, start] = useTransition(), [error, setError] = useState(""), router = useRouter(), ask = useRef<HTMLDialogElement>(null);
  const go = () => { ask.current?.close(); start(async () => { const r = await action().catch((): Result => ({ ok: false, error: "We could not reach the server. Try again." })); if (!r.ok) return setError(r.error); setError(""); onDone?.(r.data); router.refresh(); }); };
  return (
    <>
      <button type="button" className={className} disabled={pending || disabled} onClick={() => (confirm ? ask.current?.showModal() : go())} {...rest}>{children}</button>
      {error && <span role="alert" className="field-error">{error}</span>}
      {confirm && <dialog ref={ask} aria-label={confirm} className="m-auto w-[min(26rem,92vw)] rounded-[3px] bg-ivory p-7 text-left text-burgundy"><p className="text-2xl font-extrabold leading-tight">{confirm}</p><div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn btn-sm" onClick={go}>{children}</button><button type="button" className="btn btn-line btn-sm" onClick={() => ask.current?.close()}>Go back</button></div></dialog>}
    </>
  );
}
