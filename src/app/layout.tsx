import type { Metadata, Viewport } from "next";
import { Archivo, Newsreader } from "next/font/google";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/email";
import { src } from "@/lib/image";
import "./globals.css";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const reading = Newsreader({ subsets: ["latin"], axes: ["opsz"], style: ["normal"], variable: "--font-reading", display: "swap" });

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { brand } = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${brand.name}. ${brand.tagline}`, template: `%s | ${brand.name}` },
    description: brand.tagline,
    openGraph: { siteName: brand.name, type: "website", images: [src("/media/scene-table-{w}.webp", 1600)] },
  };
}
export const viewport: Viewport = { themeColor: "#171715" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { brand } = await getSettings();
  // Theme colours are validated as #rrggbb before they are ever saved.
  const theme = Object.entries(brand.theme).map(([k, v]) => `--${k}:${v}`).join(";");
  return (
    <html lang="en" className={`${display.variable} ${reading.variable}`}>
      <head><style dangerouslySetInnerHTML={{ __html: `:root{${theme}}` }} /></head>
      <body>{children}</body>
    </html>
  );
}
