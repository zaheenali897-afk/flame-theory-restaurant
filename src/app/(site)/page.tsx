import { CmsPage, cmsMetadata } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/site/JsonLd";
import { siteUrl } from "@/lib/email";
import { DAYS } from "@/lib/settings-schema";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => cmsMetadata("home");
export default async function Home() {
  const { brand, contact, hours } = await getSettings();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Restaurant", name: brand.name, description: brand.tagline, url: siteUrl(), menu: `${siteUrl()}/menu`, acceptsReservations: true,
        ...(contact.phone && { telephone: contact.phone }), ...(contact.email && { email: contact.email }), ...(contact.address && { address: { "@type": "PostalAddress", streetAddress: contact.address, addressLocality: contact.city } }),
        openingHoursSpecification: hours.days.flatMap((d, i) => (d.closed ? [] : [{ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[i], opens: d.open, closes: d.close }])) }} />
      <CmsPage slug="home" />
    </>
  );
}
