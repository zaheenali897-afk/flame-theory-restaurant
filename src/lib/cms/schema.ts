/** Section catalogue shared by the server (validation), the editor (inspector) and the site (renderer). */
import { z } from "zod";
import { SAFE_IMAGE } from "../image";

export type Field =
  | { key: string; label: string; kind: "text" | "textarea" | "rich"; max?: number; help?: string }
  | { key: string; label: string; kind: "image" | "toggle" | "products"; help?: string }
  | { key: string; label: string; kind: "link"; help?: string }
  | { key: string; label: string; kind: "number"; min: number; max: number; help?: string }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[]; help?: string }
  | { key: string; label: string; kind: "list"; item: Field[]; maxItems: number; noun: string; help?: string };

export type LinkValue = { label: string; href: string };
export type Content = Record<string, unknown>;
export type SectionType = keyof typeof SECTIONS;

const heading: Field = { key: "heading", label: "Heading", kind: "text", max: 160 };
const body: Field = { key: "body", label: "Text", kind: "textarea", max: 1200 };
const image: Field = { key: "image", label: "Image", kind: "image" };
const alt: Field = { key: "alt", label: "Image description", kind: "text", max: 200, help: "Read aloud to people who cannot see the image." };
const button = (key = "button", label = "Button"): Field => ({ key, label, kind: "link" });

type Def = { label: string; about: string; fields: Field[]; content: Content; styles?: Styles; motion?: Partial<Motion>; functional?: boolean };
const def = (d: Def) => d;

export const SECTIONS = {
  hero: def({
    label: "Hero burger (3D)", about: "The opening scene. The burger comes apart as the visitor scrolls.",
    fields: [{ key: "wordmark", label: "Wordmark", kind: "text", max: 24 }, heading, body, button("primary", "Main button"), button("secondary", "Second button"),
      { key: "layers", label: "Layer notes", kind: "list", noun: "note", maxItems: 6, item: [{ key: "name", label: "Ingredient", kind: "text", max: 40 }, { key: "reading", label: "Reading", kind: "text", max: 30 }, { key: "note", label: "Note", kind: "text", max: 120 }] },
      { key: "closing", label: "Closing line", kind: "text", max: 120 }],
    content: { wordmark: "Flame Theory", heading: "Cooked at the exact temperature it wanted.", body: "", primary: { label: "See the menu", href: "/menu" }, secondary: { label: "Book a table", href: "/reservations" }, layers: [], closing: "" },
    styles: { base: { bg: "#171715", text: "#f1e8d8" } },
  }),
  pageHeader: def({ label: "Page header", about: "Large title with an introduction.", fields: [heading, body, image, alt], content: { heading: "Page title", body: "", image: "", alt: "" }, styles: { base: { headingSize: 7, padTop: 160, padBottom: 72 } }, motion: { preset: "stagger" } }),
  statement: def({ label: "Statement", about: "One big thought that fills in as you scroll.", fields: [{ ...body, key: "text", label: "Statement", max: 500 } as Field, button()], content: { text: "Write the one thing people should remember.", button: { label: "", href: "" } }, styles: { base: { bg: "#29231f", text: "#f1e8d8", padTop: 180, padBottom: 180 } }, motion: { preset: "scroll" } }),
  featured: def({ label: "Featured dishes", about: "A full-width strip of dishes.", fields: [heading, body, { key: "products", label: "Dishes", kind: "products", help: "Leave empty to show every dish marked as featured." }, button()], content: { heading: "On the fire today", body: "", products: [], button: { label: "Full menu", href: "/menu" } }, styles: { base: { padTop: 120, padBottom: 0 } }, motion: { preset: "slide" } }),
  heat: def({ label: "Menu by temperature", about: "Dishes ranked by the heat they are cooked at.", fields: [heading, body, { key: "products", label: "Dishes", kind: "products", help: "Leave empty to use the hottest dishes with a temperature." }, { key: "limit", label: "How many", kind: "number", min: 3, max: 12 }], content: { heading: "Read the menu by heat", body: "", products: [], limit: 7 }, styles: { base: { bg: "#29231f", text: "#f1e8d8", padTop: 140, padBottom: 140 } }, motion: { preset: "reveal" } }),
  process: def({ label: "Life of a fire", about: "A dial that turns through each stage as you scroll.", fields: [heading, image, alt, { key: "steps", label: "Stages", kind: "list", noun: "stage", maxItems: 6, item: [{ key: "title", label: "Title", kind: "text", max: 40 }, { key: "reading", label: "Reading", kind: "text", max: 24 }, { key: "text", label: "Text", kind: "textarea", max: 300 }] }], content: { heading: "", image: "", alt: "", steps: [{ title: "Stage", reading: "", text: "" }] }, styles: { base: { bg: "#171715", text: "#f1e8d8" } } }),
  imageBand: def({ label: "Expanding image", about: "An image that opens to full width on scroll.", fields: [image, alt, heading, button()], content: { image: "", alt: "", heading: "", button: { label: "", href: "" } }, styles: { base: { padTop: 0, padBottom: 0 } }, motion: { preset: "scale" } }),
  split: def({ label: "Image and text", about: "Two columns: picture on one side, words on the other.", fields: [heading, body, image, alt, button(), { key: "side", label: "Image side", kind: "select", options: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }] }], content: { heading: "Heading", body: "", image: "", alt: "", button: { label: "", href: "" }, side: "right" }, motion: { preset: "parallax" } }),
  offer: def({ label: "Offer", about: "A promotion. If you mention a code, create it under Coupons first.", fields: [heading, body, { key: "code", label: "Coupon code", kind: "text", max: 30 }, button(), image, alt], content: { heading: "Offer", body: "", code: "", button: { label: "Order now", href: "/menu" }, image: "", alt: "" }, styles: { base: { bg: "#29231f", text: "#f1e8d8" } }, motion: { preset: "reveal" } }),
  reviews: def({ label: "Guest reviews", about: "Approved reviews from real customers.", functional: true, fields: [heading, { key: "empty", label: "When there are none yet", kind: "text", max: 200 }, { key: "limit", label: "How many", kind: "number", min: 1, max: 60 }], content: { heading: "What guests say", empty: "No reviews yet. Eat with us, then tell us how it was.", limit: 6 }, motion: { preset: "fade" } }),
  reserve: def({ label: "Reservation prompt", about: "Pick a date and party size, then continue to booking.", functional: true, fields: [heading, body, image, alt], content: { heading: "Book a table", body: "", image: "", alt: "" }, styles: { base: { bg: "#f1e8d8", text: "#171715" } }, motion: { preset: "reveal" } }),
  visit: def({ label: "Location and hours", about: "Uses the address and hours from Settings.", functional: true, fields: [heading, body], content: { heading: "Find the fire", body: "" }, motion: { preset: "fade" } }),
  newsletter: def({ label: "Newsletter signup", about: "Collects email addresses.", functional: true, fields: [heading, body], content: { heading: "Hear when the menu changes", body: "" }, styles: { base: { bg: "#29231f", text: "#f1e8d8" } }, motion: { preset: "fade" } }),
  faq: def({ label: "Questions", about: "Questions with answers that open.", fields: [heading, { key: "items", label: "Questions", kind: "list", noun: "question", maxItems: 30, item: [{ key: "q", label: "Question", kind: "text", max: 200 }, { key: "a", label: "Answer", kind: "textarea", max: 1500 }] }], content: { heading: "Questions", items: [] }, motion: { preset: "none" } }),
  text: def({ label: "Text", about: "Long-form writing, such as policies.", fields: [heading, { key: "body", label: "Text", kind: "rich", max: 30000, help: "Start a line with ## for a heading or - for a bullet." }], content: { heading: "", body: "" }, styles: { base: { maxWidth: 760 } }, motion: { preset: "none" } }),
  menu: def({ label: "Menu browser", about: "Search, filter and sort every dish.", functional: true, fields: [], content: {}, styles: { base: { padTop: 24 } }, motion: { preset: "none" } }),
  booking: def({ label: "Reservation form", about: "Live availability and booking.", functional: true, fields: [heading, body], content: { heading: "", body: "" }, motion: { preset: "none" } }),
  contact: def({ label: "Contact form", about: "Messages arrive in the admin inbox.", functional: true, fields: [heading, body], content: { heading: "Write to us", body: "" }, motion: { preset: "none" } }),
} as const;

export const isSectionType = (t: string): t is SectionType => Object.hasOwn(SECTIONS, t);
export const sectionDef = (t: SectionType): Def => SECTIONS[t];

// ---- styles ----
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const num = (min: number, max: number) => z.number().min(min).max(max);
export const styleSet = z.object({
  bg: color, bg2: color, angle: num(0, 360), bgImage: z.string().max(400).regex(SAFE_IMAGE), overlay: num(0, 90), text: color,
  align: z.enum(["left", "center", "right"]), headingFont: z.enum(["display", "reading"]), headingSize: num(1, 16), headingWeight: num(100, 900), headingWidth: num(62, 125), bodySize: num(0.8, 3),
  maxWidth: num(320, 1920), minHeight: num(0, 150), padTop: num(0, 400), padBottom: num(0, 400), padX: num(0, 200), marginTop: num(-200, 400), marginBottom: num(-200, 400),
  borderWidth: num(0, 20), borderColor: color, radius: num(0, 200), imagePosition: z.enum(["center", "top", "bottom", "left", "right"]), hidden: z.boolean(),
}).partial();
export type StyleSet = z.infer<typeof styleSet>;
export const stylesSchema = z.object({ base: styleSet, tablet: styleSet, mobile: styleSet }).partial();
export type Styles = z.infer<typeof stylesSchema>;
export type Device = keyof Required<Styles>;

export const MOTION_PRESETS = ["none", "fade", "reveal", "slide", "scale", "parallax", "scroll", "stagger"] as const;
export const motionSchema = z.object({ preset: z.enum(MOTION_PRESETS), duration: num(0.2, 2.5), delay: num(0, 1.5), distance: num(0, 200) });
export type Motion = z.infer<typeof motionSchema>;
export const DEFAULT_MOTION: Motion = { preset: "fade", duration: 0.9, delay: 0, distance: 48 };

export type Section = { id: string; type: SectionType; name: string; visible: boolean; content: Content; styles: Styles; motion: Motion };

const SAFE_HREF = /^(\/(?!\/)[^\s]*|#[\w-]*|https:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d\s()-]+)$/;

/** Keeps only declared fields, coerced and length-capped. There is no field type that can carry markup or script. */
function cleanField(f: Field, v: unknown): unknown {
  const str = (max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  switch (f.kind) {
    case "text": case "textarea": case "rich": return str(f.max ?? 500);
    case "image": { const s = str(400); return SAFE_IMAGE.test(s) ? s : ""; }
    case "toggle": return v === true;
    case "number": return typeof v === "number" && Number.isFinite(v) ? Math.min(f.max, Math.max(f.min, v)) : f.min;
    case "select": return f.options.some((o) => o.value === v) ? v : f.options[0].value;
    case "products": return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length < 40).slice(0, 24) : [];
    case "link": { const l = (v ?? {}) as Partial<LinkValue>; const href = String(l.href ?? "").trim().slice(0, 300); return { label: String(l.label ?? "").slice(0, 60), href: SAFE_HREF.test(href) ? href : "" }; }
    case "list": return Array.isArray(v) ? v.slice(0, f.maxItems).map((row) => Object.fromEntries(f.item.map((g) => [g.key, cleanField(g, (row as Content)?.[g.key])]))) : [];
  }
}

export function cleanSection(raw: unknown): Section | null {
  const r = z.object({ id: z.string().regex(/^[\w-]{1,40}$/), type: z.string(), name: z.string().max(80).catch(""), visible: z.boolean().catch(true), content: z.record(z.string(), z.unknown()).catch({}), styles: z.unknown(), motion: z.unknown() }).safeParse(raw);
  if (!r.success || !isSectionType(r.data.type)) return null;
  const d = sectionDef(r.data.type);
  const content = Object.fromEntries(d.fields.map((f) => [f.key, cleanField(f, r.data.content[f.key] ?? d.content[f.key])]));
  return {
    id: r.data.id, type: r.data.type, name: r.data.name, visible: r.data.visible, content,
    styles: cleanStyles(r.data.styles), motion: motionSchema.catch({ ...DEFAULT_MOTION, ...d.motion }).parse({ ...DEFAULT_MOTION, ...d.motion, ...(r.data.motion as object) }),
  };
}

function cleanStyles(raw: unknown): Styles {
  const out: Styles = {};
  for (const d of ["base", "tablet", "mobile"] as const) {
    const set = (raw as Styles | undefined)?.[d];
    if (!set || typeof set !== "object") continue;
    // One bad value must not throw away the rest of the set.
    const ok = Object.entries(set).filter(([k, v]) => k in styleSet.shape && styleSet.safeParse({ [k]: v }).success && v !== undefined);
    if (ok.length) out[d] = Object.fromEntries(ok) as StyleSet;
  }
  return out;
}

export const newSection = (type: SectionType, id: string): Section => cleanSection({ id, type, name: "", visible: true, content: SECTIONS[type].content, styles: sectionDef(type).styles ?? {}, motion: {} })!;

// ---- css ----
function declarations(s: StyleSet) {
  const o: string[] = [];
  const set = (k: string, v: string | number | undefined) => v !== undefined && o.push(`${k}:${v}`);
  set("--s-bg", s.bg); set("--s-text", s.text); set("--s-align", s.align);
  set("--s-justify", s.align && { left: "flex-start", center: "center", right: "flex-end" }[s.align]);
  set("--s-mx", s.align && { left: "0", center: "auto", right: "auto 0" }[s.align]);
  set("--s-h-size", s.headingSize && `${s.headingSize}rem`); set("--s-h-weight", s.headingWeight); set("--s-h-width", s.headingWidth && `${s.headingWidth}%`);
  set("--s-h-font", s.headingFont && (s.headingFont === "reading" ? "var(--font-reading)" : "var(--font-display)"));
  set("--s-b-size", s.bodySize && `${s.bodySize}rem`); set("--s-max", s.maxWidth && `${s.maxWidth}px`); set("--s-img", s.imagePosition);
  set("min-height", s.minHeight !== undefined ? `${s.minHeight}vh` : undefined);
  set("--s-pt", s.padTop !== undefined ? `${s.padTop}px` : undefined); set("--s-pb", s.padBottom !== undefined ? `${s.padBottom}px` : undefined); set("--s-px", s.padX !== undefined ? `${s.padX}px` : undefined);
  set("margin-top", s.marginTop !== undefined ? `${s.marginTop}px` : undefined); set("margin-bottom", s.marginBottom !== undefined ? `${s.marginBottom}px` : undefined);
  if (s.borderWidth !== undefined) o.push(`border:${s.borderWidth}px solid ${s.borderColor ?? "currentColor"}`);
  set("border-radius", s.radius !== undefined ? `${s.radius}px` : undefined);
  const layers: string[] = [];
  if (s.bgImage) { const k = Math.round((s.overlay ?? 0) * 2.55).toString(16).padStart(2, "0"); const c = (s.bg ?? "#171715") + k; layers.push(`linear-gradient(${c},${c})`, `url("${s.bgImage.replace("{w}", "1600")}") ${s.imagePosition ?? "center"}/cover`); }
  else if (s.bg2) layers.push(`linear-gradient(${s.angle ?? 180}deg,${s.bg ?? "transparent"},${s.bg2})`);
  if (layers.length) o.push(`background:${layers.join(",")}`);
  if (s.hidden) o.push("display:none");
  return o.join(";");
}

/** Values are already whitelisted by `styleSet`, so nothing here can break out of the rule. */
export function sectionCss(section: Section) {
  const sel = `[data-section="${section.id}"]`;
  const { base, tablet, mobile } = section.styles;
  return [
    base && `${sel}{${declarations(base)}}`,
    tablet && `@media(max-width:1023px){${sel}{${declarations({ ...(tablet.overlay !== undefined || tablet.bg2 ? { bgImage: base?.bgImage, bg: base?.bg } : {}), ...tablet })}}}`,
    mobile && `@media(max-width:639px){${sel}{${declarations({ ...(mobile.overlay !== undefined || mobile.bg2 ? { bgImage: base?.bgImage, bg: base?.bg } : {}), ...mobile })}}}`,
  ].filter(Boolean).join("");
}

/** Whether a ground is light enough to need dark lettering. Controls inside a section follow it. */
export function isLight(hex: string | undefined) {
  if (!hex) return false;
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3;
}
export const groundClass = (hex: string | undefined) => (isLight(hex) ? "on-light" : "on-dark");
