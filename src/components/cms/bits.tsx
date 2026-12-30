import Link from "next/link";
import { createContext, useContext } from "react";
import type { LinkValue, Section } from "@/lib/cms/schema";

export const str = (s: Section, k: string) => (typeof s.content[k] === "string" ? (s.content[k] as string) : "");
export const link = (s: Section, k: string) => s.content[k] as LinkValue | undefined;
export const rows = (s: Section, k: string) => (Array.isArray(s.content[k]) ? (s.content[k] as Record<string, string>[]) : []);

/** The first section on a page carries its h1, whatever type it is. */
export const FirstSection = createContext(false);

/** data-f names the field, so clicking text in the editor preview opens the matching control. */
export function Title({ s, k = "heading", as, className = "" }: { s: Section; k?: string; as?: "h1" | "h2"; className?: string }) {
  const text = str(s, k), first = useContext(FirstSection), Tag = as ?? (first ? "h1" : "h2");
  return text ? <Tag data-m data-f={k} className={`sec-title ${className}`}>{text}</Tag> : null;
}
export function Body({ s, k = "body", className = "" }: { s: Section; k?: string; className?: string }) {
  const text = str(s, k);
  return text ? <p data-m data-f={k} className={`reading whitespace-pre-line ${className}`}>{text}</p> : null;
}
export function Cta({ s, k = "button", className = "btn" }: { s: Section; k?: string; className?: string }) {
  const l = link(s, k);
  if (!l?.label || !l.href) return null;
  const props = { "data-m": true, "data-f": k, className };
  return l.href.startsWith("/") ? <Link href={l.href} {...props}>{l.label}</Link> : <a href={l.href} {...props} {...(l.href.startsWith("https") && { rel: "noopener noreferrer", target: "_blank" })}>{l.label}</a>;
}
