"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Keeps the order list current while the tab is open. */
export function LiveRefresh() { const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (!document.hidden) r.refresh(); }, 20000); return () => clearInterval(t); }, [r]); return <span className="text-sm">Updates every 20 seconds</span>; }
