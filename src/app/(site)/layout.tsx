import { CartProvider } from "@/components/site/Cart";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <CartProvider>
      <a href="#main" className="skip">Skip to content</a>
      <SmoothScroll />
      <Header settings={{ brand: settings.brand, navigation: settings.navigation }} />
      <main id="main" tabIndex={-1} className="min-h-[70svh] overflow-x-clip outline-none">{children}</main>
      <Footer settings={settings} />
    </CartProvider>
  );
}
