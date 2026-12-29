"use client";
import { useState } from "react";
import { deleteMyReview, editMyReview, submitReview } from "@/server/actions/guest";
import { ActionButton } from "./ActionButton";
import { FieldRow, Form, Submit } from "./Form";
import { Stars } from "../cms/widgets";

function Rating({ value }: { value?: number }) {
  const [n, setN] = useState(value ?? 0);
  return <fieldset><legend className="mb-2 font-semibold">Rating</legend><div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <label key={i} className="grid h-12 w-12 cursor-pointer place-items-center text-4xl leading-none has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-(--focus)"><input type="radio" name="rating" value={i} checked={n === i} onChange={() => setN(i)} required className="sr-only" /><span aria-hidden className={i <= n ? "text-ember" : "opacity-30"}>★</span><span className="sr-only">{i} {i === 1 ? "star" : "stars"}</span></label>)}</div></fieldset>;
}
export function NewReview({ dishes, dish }: { dishes: { id: string; name: string }[]; dish: string }) {
  return (
    <Form action={submitReview} reset refresh className="grid gap-5">
      <label className="field"><span>What did you have?</span><select name="productId" defaultValue={dish} className="input"><option value="">The restaurant overall</option>{dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <Rating /><FieldRow label="Your review" name="body" area minLength={10} maxLength={1500} required />
      <label className="field"><span>Photo (optional, up to 4 MB)</span><input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="input" /></label>
      <Submit>Send review</Submit>
    </Form>
  );
}
type Mine = { id: string; rating: number; body: string; status: "PENDING" | "APPROVED" | "REJECTED"; dish: string };
const STATE = { PENDING: "Waiting to be checked", APPROVED: "Published", REJECTED: "Not published" };
export function MyReview({ r }: { r: Mine }) {
  const [edit, setEdit] = useState(false);
  return (
    <li className="border-t-2 border-(--line) py-6 last:border-b-2"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><strong className="text-xl">{r.dish}</strong><span className="font-semibold">{STATE[r.status]}</span></div>
      {edit ? <Form action={editMyReview} refresh onDone={() => setEdit(false)} className="grid gap-4"><input type="hidden" name="id" value={r.id} /><Rating value={r.rating} /><FieldRow label="Your review" name="body" area defaultValue={r.body} minLength={10} maxLength={1500} required /><div className="flex gap-3"><Submit className="btn btn-sm">Save review</Submit><button type="button" className="btn btn-line btn-sm" onClick={() => setEdit(false)}>Keep as it was</button></div></Form>
        : <><Stars value={r.rating} /><p className="reading mt-2 whitespace-pre-line">{r.body}</p><div className="mt-4 flex gap-3"><button type="button" className="btn btn-dark btn-sm" onClick={() => setEdit(true)}>Edit</button><ActionButton action={() => deleteMyReview(r.id)} confirm="Delete this review?" className="btn btn-line btn-sm">Delete</ActionButton></div></>}</li>
  );
}
