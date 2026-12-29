"use client";
import { useState } from "react";
import { toMinor } from "@/lib/money";
import { editReservation, makeResetLink, saveCoupon, setRestricted, setRole } from "@/server/actions/admin";
import { ActionButton } from "../site/ActionButton";
import { FieldRow, Form, Submit } from "../site/Form";
import { useClose } from "./Popup";

export function ReservationForm({ r }: { r: { id: string; date: string; time: string; guests: number; adminNote: string } }) {
  const close = useClose();
  return <Form action={editReservation} refresh onDone={close} className="grid gap-4"><input type="hidden" name="id" value={r.id} /><div className="grid gap-4 sm:grid-cols-3"><FieldRow label="Date" name="date" type="date" defaultValue={r.date} required /><FieldRow label="Time" name="time" type="time" defaultValue={r.time} required /><FieldRow label="Guests" name="guests" type="number" min={1} defaultValue={r.guests} required /></div><FieldRow label="Staff note" name="adminNote" area defaultValue={r.adminNote} help="Only staff see this." /><Submit>Save booking</Submit></Form>;
}
export function CouponForm({ currency }: { currency: string }) {
  const close = useClose(), [kind, setKind] = useState("percent");
  // Money is typed in whole currency and sent in minor units.
  const send = (f: FormData) => { const minor = (k: string) => f.set(k, String(toMinor(Number(f.get(k)) || 0, currency))); if (kind === "amount") minor("value"); minor("minSubtotal"); return saveCoupon(f); };
  return <Form action={send} refresh onDone={close} className="grid gap-4"><FieldRow label="Code" name="code" required maxLength={30} /><div className="grid gap-4 sm:grid-cols-2"><label className="field"><span>Takes off</span><select name="kind" className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="percent">A percentage</option><option value="amount">A fixed amount ({currency})</option></select></label><FieldRow label={kind === "percent" ? "Percent" : `Amount in ${currency}`} name="value" type="number" step={kind === "percent" ? 1 : 0.01} min={0} required /></div><div className="grid gap-4 sm:grid-cols-3"><FieldRow label={`Minimum order (${currency})`} name="minSubtotal" type="number" step="0.01" min={0} defaultValue={0} /><FieldRow label="Total uses" name="maxUses" type="number" min={0} defaultValue={0} help="0 means no limit." /><FieldRow label="Last day" name="expiresAt" type="date" /></div><Submit>Create coupon</Submit></Form>;
}
export function ResetLink({ userId }: { userId: string }) {
  const [url, setUrl] = useState("");
  return <div className="grid gap-3"><ActionButton action={() => makeResetLink(userId)} onDone={(d) => setUrl((d as { url: string }).url)} confirm="Make a password reset link? Only give it to the person who owns this account." className="btn btn-dark btn-sm justify-self-start">Make password reset link</ActionButton>{url && <label className="field"><span>Works once, for one hour</span><input readOnly value={url} className="input" onFocus={(e) => e.target.select()} /></label>}</div>;
}
export function RestrictForm({ userId, restricted }: { userId: string; restricted: boolean }) {
  const [note, setNote] = useState("");
  return restricted ? <ActionButton action={() => setRestricted(userId, false)}>Lift restriction</ActionButton> : <div className="grid gap-3"><label className="field"><span>Reason (only staff see this)</span><input className="input" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></label><ActionButton action={() => setRestricted(userId, true, note)} confirm="Restrict this account? They will be logged out and cannot log in." className="btn btn-sm justify-self-start">Restrict account</ActionButton></div>;
}
export function RoleForm() {
  return <Form action={setRole} refresh reset className="grid items-end gap-4 md:grid-cols-[1fr_14rem_auto]"><FieldRow label="Email of an existing account" name="email" type="email" required /><label className="field"><span>Role</span><select name="role" className="input" defaultValue="STAFF"><option value="STAFF">Staff</option><option value="MANAGER">Manager</option><option value="OWNER">Owner</option><option value="CUSTOMER">Customer (no access)</option></select></label><Submit>Set role</Submit></Form>;
}
