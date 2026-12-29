"use client";
import Link from "next/link";
import { useState } from "react";
import { createOwner, login, logout, requestReset, resetPassword, signup } from "@/server/actions/account";
import { FieldRow, Form, Submit } from "./Form";

// A full page load clears every cached view from the previous visitor.
const go = (d: unknown) => window.location.assign((d as { next: string }).next);
const NewPassword = ({ label = "Password" }: { label?: string }) => <FieldRow label={label} name="password" type="password" autoComplete="new-password" minLength={10} help="At least 10 characters." required />;

export function LoginForm({ next }: { next: string }) {
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return <Form action={login} onDone={go} className="grid gap-5"><input type="hidden" name="next" value={next} /><FieldRow label="Email" name="email" type="email" autoComplete="email" required /><FieldRow label="Password" name="password" type="password" autoComplete="current-password" required /><Submit>Log in</Submit><p className="flex flex-wrap justify-between gap-3"><Link href="/forgot-password" className="link">Forgot your password?</Link><Link href={`/signup${q}`} className="link">Create an account</Link></p></Form>;
}
export function SignupForm({ next }: { next: string }) {
  return <Form action={signup} onDone={go} className="grid gap-5"><input type="hidden" name="next" value={next} /><FieldRow label="Name" name="name" autoComplete="name" required /><FieldRow label="Email" name="email" type="email" autoComplete="email" required /><NewPassword /><Submit>Create account</Submit><p>Already have one? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Log in</Link></p></Form>;
}
export function ForgotForm({ contact }: { contact: string }) {
  const [sent, setSent] = useState<boolean | null>(null);
  if (sent) return <p role="status" className="reading">If that email has an account, a link to choose a new password is on its way. It works for one hour.</p>;
  if (sent === false) return <p role="status" className="reading">We cannot send reset emails yet. {contact ? `Contact us at ${contact}` : "Contact the restaurant"} and we will give you a one-time link to choose a new password.</p>;
  return <Form action={requestReset} onDone={(d) => setSent((d as { sent: boolean }).sent)} className="grid gap-5"><FieldRow label="Email" name="email" type="email" autoComplete="email" required /><Submit>Send reset link</Submit></Form>;
}
export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  return done ? <div role="status"><p className="reading mb-6">Your password is changed. Log in with the new one.</p><Link href="/login" className="btn">Log in</Link></div> : <Form action={resetPassword} onDone={() => setDone(true)} className="grid gap-5"><input type="hidden" name="token" value={token} /><NewPassword label="New password" /><Submit>Change password</Submit></Form>;
}
export function SetupForm() {
  return <Form action={createOwner} onDone={go} className="grid gap-5"><FieldRow label="Setup code" name="token" type="password" autoComplete="off" help="The value of SETUP_TOKEN in your hosting settings." required /><FieldRow label="Your name" name="name" autoComplete="name" required /><FieldRow label="Email" name="email" type="email" autoComplete="email" required /><NewPassword /><Submit>Create owner account</Submit></Form>;
}
export const LogoutButton = ({ className = "btn btn-line btn-sm" }: { className?: string }) => <button type="button" className={className} onClick={() => logout().finally(() => window.location.assign("/"))}>Log out</button>;
