"use client";
import { useRouter } from "next/navigation";
import { createPage } from "@/server/actions/pages";
import { FieldRow, Form, Submit } from "../site/Form";
export function NewPage() { const router = useRouter(); return <Form action={(f) => createPage(String(f.get("title")))} onDone={(d) => router.push(`/admin/editor/${(d as { slug: string }).slug}`)} className="grid gap-4"><FieldRow label="Page title" name="title" required maxLength={80} /><Submit>Create page</Submit></Form>; }
