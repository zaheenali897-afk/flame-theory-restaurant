/** Production builds bring the database up to date first. Preview builds never touch a database. */
import { execSync } from "node:child_process";
const run = (c) => execSync(c, { stdio: "inherit" });
if (process.env.VERCEL_ENV === "production") {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set for Production in the Vercel project settings.");
  run("prisma migrate deploy");
  run("tsx prisma/seed.ts"); // adds the starter content once, then does nothing
}
run("next build");
