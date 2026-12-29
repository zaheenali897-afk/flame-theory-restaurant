"use client";
import { createContext, useContext, useRef } from "react";
const Close = createContext<() => void>(() => {});
export const useClose = () => useContext(Close);
/** A button that opens a small form in a dialog. */
export function Popup({ label, title, children, className = "btn btn-line btn-sm", wide }: { label: string; title: string; children: React.ReactNode; className?: string; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), close = () => ref.current?.close();
  return <><button type="button" className={className} onClick={() => ref.current?.showModal()}>{label}</button><dialog ref={ref} aria-label={title} className={`admin m-auto max-h-[92dvh] overflow-y-auto rounded-[3px] bg-ivory p-6 text-left text-burgundy ${wide ? "w-[min(48rem,94vw)]" : "w-[min(30rem,94vw)]"}`}><div className="mb-5 flex items-center justify-between gap-4"><h2>{title}</h2><button type="button" className="btn btn-line btn-sm" onClick={close}>Close</button></div><Close value={close}>{children}</Close></dialog></>;
}
