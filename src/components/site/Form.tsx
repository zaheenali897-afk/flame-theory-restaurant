"use client";
import { createContext, useContext, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Result } from "@/lib/action";

type State = { pending: boolean; fields: Record<string, string> };
const Ctx = createContext<State>({ pending: false, fields: {} });
type Props = Omit<React.ComponentProps<"form">, "action"> & { action: (f: FormData) => Promise<Result<unknown>>; onDone?: (data: unknown) => void; reset?: boolean; refresh?: boolean };

/** Submits to a server action, keeps what was typed on failure, and announces the outcome. */
export function Form({ action, onDone, reset, refresh, children, className = "", ...rest }: Props) {
  const [pending, start] = useTransition(), [res, setRes] = useState<Result<unknown> | null>(null), router = useRouter(), form = useRef<HTMLFormElement>(null);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    start(async () => {
      const r = await action(data).catch((): Result => ({ ok: false, error: "We could not reach the server. Check your connection and try again." }));
      setRes(r);
      if (!r.ok) { const first = Object.keys(r.fields ?? {})[0]; if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
      if (reset) form.current?.reset();
      if (refresh) router.refresh();
      onDone?.(r.data);
    });
  };
  return (
    <Ctx value={{ pending, fields: res && !res.ok ? (res.fields ?? {}) : {} }}>
      <form ref={form} method="post" noValidate={false} onSubmit={submit} className={className} {...rest}>{children}
        <p role="status" aria-live="polite" className={`w-full font-semibold empty:hidden ${res?.ok ? "" : "field-error !text-base"}`}>{res ? (res.ok ? res.message : res.error) : ""}</p></form>
    </Ctx>
  );
}
export function Submit({ children, className = "btn", ...rest }: React.ComponentProps<"button">) {
  const { pending } = useContext(Ctx);
  return <button className={className} disabled={pending} {...rest}>{pending ? "One moment" : children}</button>;
}
export function FieldRow({ label, name, area, help, className = "", ...rest }: { label: string; name: string; area?: boolean; help?: string } & Omit<React.ComponentProps<"input"> & React.ComponentProps<"textarea">, "ref">) {
  const id = useId(), err = useContext(Ctx).fields[name], note = err || help;
  const p = { id, name, className: "input", "aria-invalid": Boolean(err), "aria-describedby": note ? `${id}-n` : undefined, ...rest };
  return <div className={`field ${className}`}><label htmlFor={id}>{label}</label>{area ? <textarea {...p} /> : <input {...p} />}{note && <span id={`${id}-n`} className={err ? "field-error !font-semibold" : "!text-[0.9rem] !font-normal"}>{note}</span>}</div>;
}
