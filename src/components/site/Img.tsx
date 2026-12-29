import { src, srcSet } from "@/lib/image";

type Props = Omit<React.ComponentProps<"img">, "src" | "srcSet"> & { url: string; alt: string; sizes: string; priority?: boolean };
export function Img({ url, alt, sizes, priority, className = "", ...rest }: Props) {
  if (!url) return <span aria-hidden className={`block bg-surface ${className}`} />;
  return <img {...rest} src={src(url)} srcSet={srcSet(url)} sizes={sizes} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" className={className} />;
}
