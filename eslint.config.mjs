import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "src/generated/**", ".claude/**", "next-env.d.ts"] },
  ...next,
  ...ts,
  // Images are pre-rendered at fixed widths and served with srcset, so next/image adds nothing.
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
