import { z } from "zod";
import { SAFE_IMAGE } from "./image";

const image = z.string().max(400).regex(SAFE_IMAGE, "Choose an image from the library.");

/** An article is a list of text and pictures. Text is plain, with "## " for headings and "- " for lists. */
export const block = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().trim().max(20000) }),
  z.object({ type: z.literal("image"), url: image, alt: z.string().trim().max(300), caption: z.string().trim().max(300), tall: z.boolean() }),
]);
export type Block = z.infer<typeof block>;

export const postSchema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().trim().min(1, "Enter a title.").max(140),
  slug: z.string().trim().max(80),
  topic: z.string().trim().max(40),
  excerpt: z.string().trim().max(300),
  cover: z.union([z.literal(""), image]),
  coverAlt: z.string().trim().max(300),
  blocks: z.array(block).max(60),
  productId: z.string().max(40).nullable(),
  published: z.boolean(),
}).superRefine((p, ctx) => {
  if (!p.published) return;
  if (!p.cover) ctx.addIssue({ code: "custom", path: ["cover"], message: "Choose a main picture before publishing." });
  if (!p.blocks.some((b) => b.type === "text" && b.text)) ctx.addIssue({ code: "custom", path: ["blocks"], message: "Write some text before publishing." });
});
export type PostInput = z.input<typeof postSchema>;

/** Anything stored that no longer fits is left out rather than breaking the page. */
export const parseBlocks = (raw: unknown): Block[] => (Array.isArray(raw) ? raw.flatMap((b) => { const r = block.safeParse(b); return r.success ? [r.data] : []; }) : []);

export const readingMinutes = (blocks: Block[]) => Math.max(1, Math.ceil(blocks.reduce((n, b) => n + (b.type === "text" ? b.text.split(/\s+/).filter(Boolean).length : 0), 0) / 220));
